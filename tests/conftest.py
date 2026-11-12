import os
from pathlib import Path
import pytest


@pytest.fixture(scope="session")
def spark():
    if not os.environ.get("JAVA_HOME"):
        candidates = list(Path(".tools/java").glob("jdk-*"))
        if candidates:
            os.environ["JAVA_HOME"] = str(candidates[0].resolve())
    os.environ.setdefault("PYSPARK_PYTHON", __import__("sys").executable)
    os.environ.setdefault("SPARK_LOCAL_IP", "127.0.0.1")
    from pipeline.run import spark_session
    instance = spark_session()
    yield instance
    instance.stop()
