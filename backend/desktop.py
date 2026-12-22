from __future__ import annotations

import threading
import time
import uvicorn
import webview

from backend.app import app


def main() -> None:
    config = uvicorn.Config(app, host="127.0.0.1", port=8000, log_level="warning")
    server = uvicorn.Server(config)
    threading.Thread(target=server.run, daemon=True).start()

    for _ in range(200):
        if server.started:
            break
        time.sleep(0.05)

    webview.create_window("DocVault", "http://127.0.0.1:8000", width=1420, height=900, min_size=(960, 620))
    webview.start()
    server.should_exit = True


if __name__ == "__main__":
    main()
