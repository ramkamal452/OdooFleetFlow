import os
import django
import sys

# Set up Django
sys.path.append('backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'fleetflow.settings')
django.setup()

from apps.accounts.models import CustomUser
from apps.accounts.serializers import UserSerializer
from apps.trips.models import Trip
from apps.trips.serializers import TripListSerializer

def diagnostic():
    print("--- Diagnostic Start ---")
    
    # Check Users
    print("\n[Users]")
    try:
        users = CustomUser.objects.all()
        print(f"Count: {users.count()}")
        if users.exists():
            u = users.first()
            print(f"First User: {u.email}")
            ser = UserSerializer(u)
            print(f"Serialized First User Data: {ser.data.keys()}")
    except Exception as e:
        print(f"User Error: {str(e)}")
        import traceback
        traceback.print_exc()

    # Check Trips
    print("\n[Trips]")
    try:
        trips = Trip.objects.all()
        print(f"Count: {trips.count()}")
        if trips.exists():
            t = trips.first()
            print(f"First Trip Reference: {t.trip_reference}")
            ser = TripListSerializer(t)
            print(f"Serialized First Trip Data: {ser.data.keys()}")
        else:
            print("No trips found.")
    except Exception as e:
        print(f"Trip Error: {str(e)}")
        import traceback
        traceback.print_exc()

    print("\n--- Diagnostic End ---")

if __name__ == "__main__":
    diagnostic()
