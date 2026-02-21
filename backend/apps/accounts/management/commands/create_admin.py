"""
Management command to create the admin superuser from .env credentials.
Run: python manage.py create_admin
"""
from django.core.management.base import BaseCommand
from decouple import config


class Command(BaseCommand):
    help = 'Create admin superuser from .env credentials'

    def handle(self, *args, **options):
        from apps.accounts.models import CustomUser

        email = config('ADMIN_EMAIL', default='admin@fleetflow.com')
        username = config('ADMIN_USERNAME', default='admin')
        password = config('ADMIN_PASSWORD', default='Admin@1234')

        if CustomUser.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(f'Admin user already exists: {email}'))
            return

        user = CustomUser.objects.create_superuser(
            email=email,
            username=username,
            password=password,
        )
        user.first_name = 'Fleet'
        user.last_name = 'Admin'
        user.save()
        self.stdout.write(self.style.SUCCESS(
            f'✅ Admin created: {email} / {password}'
        ))
