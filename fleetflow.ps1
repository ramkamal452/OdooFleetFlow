param (
    [Parameter(Mandatory=$true, Position=0)]
    [ValidateSet("setup", "start", "restart")]
    [string]$Action
)

$PSScriptRoot = Get-Location

function Check-Admin {
    Write-Host "🔍 Checking for Admin user..." -ForegroundColor Cyan
    $exists = & "$PSScriptRoot\venv\Scripts\python.exe" "$PSScriptRoot\backend\manage.py" shell -c "from apps.accounts.models import CustomUser; print(CustomUser.objects.filter(role='manager').exists())"
    if ($exists.Trim() -eq "False") {
        Write-Host "👤 No Manager found in database. Let's create one." -ForegroundColor Yellow
        $email = Read-Host "Enter Admin Email (e.g., admin@fleetflow.com)"
        $username = Read-Host "Enter Admin Username (e.g., admin)"
        $password = Read-Host "Enter Admin Password"
        & "$PSScriptRoot\venv\Scripts\python.exe" "$PSScriptRoot\backend\manage.py" shell -c "from apps.accounts.models import CustomUser; CustomUser.objects.create_superuser(email='$email', username='$username', password='$password', role='manager')"
        Write-Host "✅ Admin user created successfully." -ForegroundColor Green
    } else {
        Write-Host "✅ Admin user already exists." -ForegroundColor Green
    }
}

function Start-Servers {
    Write-Host "🚀 Starting FleetFlow Servers..." -ForegroundColor Cyan
    
    # 1. Start Backend (Port 8000)
    Write-Host "👉 Starting Django Backend on http://localhost:8000..." -ForegroundColor Gray
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; ..\venv\Scripts\python.exe manage.py runserver" -Title "FleetFlow Backend"

    # 2. Start Frontend (Port 8080)
    Write-Host "👉 Starting Frontend on http://localhost:8080..." -ForegroundColor Gray
    # Use Python's built-in http.server to avoid external dependencies like npx
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "..\venv\Scripts\python.exe -m http.server 8080 --directory frontend" -Title "FleetFlow Frontend"

    Write-Host "------------------------------------------------------------" -ForegroundColor DarkGray
    Write-Host "✨ FleetFlow is running!" -ForegroundColor Green
    Write-Host "🔗 Backend API:  http://localhost:8000/api/"
    Write-Host "🔗 Frontend Web: http://localhost:8080/index.html"
    Write-Host "------------------------------------------------------------" -ForegroundColor DarkGray
}

function Stop-Servers {
    Write-Host "🛑 Stopping existing FleetFlow processes..." -ForegroundColor Yellow
    # Stop processes on 8000 and 8080
    Get-Process -Name "python" -ErrorAction SilentlyContinue | ForEach-Object {
        try {
            $ports = Get-NetTCPConnection -ProcessId $_.Id -ErrorAction SilentlyContinue
            if ($ports | Where-Object { $_.LocalPort -eq 8000 -or $_.LocalPort -eq 8080 }) {
                Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
            }
        } catch {}
    }
}

switch ($Action) {
    "setup" {
        Write-Host "🛠  Step 1: Environment Setup" -ForegroundColor Cyan
        
        # 1. Create venv if missing
        if (-not (Test-Path "venv")) {
            Write-Host "📦 Creating Virtual Environment..."
            python -m venv venv
        }

        # 2. Create .env if missing
        if (-not (Test-Path "backend\.env")) {
            Write-Host "📝 Creating .env from defaults..."
            $secret = [Guid]::NewGuid().ToString()
            $envTemplate = @"
# FleetFlow Environment Configuration
SECRET_KEY=$secret
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
DB_USE_MYSQL=False
ADMIN_EMAIL=admin@fleetflow.com
ADMIN_USERNAME=admin
ADMIN_PASSWORD=Admin@1234
CORS_ALLOWED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080
"@
            $envTemplate | Out-File -FilePath "backend\.env" -Encoding utf8
        }

        # 3. Install Requirements
        Write-Host "📥 Installing Python dependencies..."
        & "$PSScriptRoot\venv\Scripts\pip" install -r "$PSScriptRoot\backend\requirements.txt"
        
        # Fall through to start
        Write-Host "✅ Setup Complete. Proceeding to Start..." -ForegroundColor Green
        & $PSCommandPath start
    }

    "start" {
        Write-Host "🚦  Step 2: Database & Servers" -ForegroundColor Cyan
        
        # Check venv
        if (-not (Test-Path "venv")) {
            Write-Error "Virtual environment not found. Please run '.\fleetflow.ps1 setup' first."
            exit
        }

        # Migrations
        Write-Host "🗄️  Applying database migrations..."
        & "$PSScriptRoot\venv\Scripts\python.exe" "$PSScriptRoot\backend\manage.py" makemigrations
        & "$PSScriptRoot\venv\Scripts\python.exe" "$PSScriptRoot\backend\manage.py" migrate

        # Check Admin
        Check-Admin

        # Run
        Start-Servers
    }

    "restart" {
        Stop-Servers
        & $PSCommandPath start
    }
}
