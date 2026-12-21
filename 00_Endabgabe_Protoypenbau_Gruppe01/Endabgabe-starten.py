from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).parent.resolve()))) as server:
    url = f'http://127.0.0.1:{server.server_port}/02_Webseite/'
    print(url, flush=True)
    webbrowser.open(url)
    server.serve_forever()
