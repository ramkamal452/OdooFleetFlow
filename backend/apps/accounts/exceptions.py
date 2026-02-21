"""Custom exception handler"""
from rest_framework.views import exception_handler
from rest_framework.response import Response


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None:
        return Response({
            'error': True,
            'message': response.data if isinstance(response.data, str) else str(response.data),
            'details': response.data,
        }, status=response.status_code)
    return response
