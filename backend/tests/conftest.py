import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
os.environ.setdefault("AWS_REGION", "ap-southeast-2")
os.environ.setdefault("AWS_DEFAULT_REGION", "ap-southeast-2")
os.environ.setdefault("TABLE", "test-readings")
os.environ.setdefault("BUCKET", "test-raw")
os.environ.setdefault("CPCB_API_KEY", "test-key")
