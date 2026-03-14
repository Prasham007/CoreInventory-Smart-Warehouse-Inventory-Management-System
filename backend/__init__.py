import sys, os
# Ensure the backend directory is on the path so both
# "from ..module" and "from module" work correctly
_backend_dir = os.path.dirname(os.path.abspath(__file__))
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)
