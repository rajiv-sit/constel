from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
import urllib.request
import urllib.error

GROUP_URLS = {
    "starlink": [
        "https://celestrak.org/NORAD/elements/gp.php?GROUP=starlink&FORMAT=tle"
    ],
    "gps-ops": ["https://celestrak.org/NORAD/elements/gp.php?GROUP=gps-ops&FORMAT=tle"],
    "galileo": ["https://celestrak.org/NORAD/elements/gp.php?GROUP=galileo&FORMAT=tle"],
    "glo-ops": ["https://celestrak.org/NORAD/elements/gp.php?GROUP=glo-ops&FORMAT=tle"],
    "kuiper": ["https://celestrak.org/NORAD/elements/gp.php?GROUP=kuiper&FORMAT=tle"],
}

REQUEST_HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "text/plain,text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://celestrak.org/",
    "Origin": "https://celestrak.org"
}


class TLEProxyHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)

        if parsed.path != "/api/tle":
            self.send_response(404)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b"Not found")
            return

        params = parse_qs(parsed.query)
        group = params.get("group", [""])[0]
        urls = GROUP_URLS.get(group)

        if not urls:
            self.send_response(400)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(f"Unknown group: {group}".encode("utf-8"))
            return

        last_error = None
        for url in urls:
            try:
                request = urllib.request.Request(url, headers=REQUEST_HEADERS)
                with urllib.request.urlopen(request, timeout=20) as response:
                    data = response.read()

                self.send_response(200)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(data)
                return
            except urllib.error.HTTPError as error:
                last_error = f"Upstream HTTP error for {group} from {url}: {error.code}"
            except Exception as error:
                last_error = f"Proxy fetch failed for {group} from {url}: {error}"

        self.send_response(502)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write((last_error or f"Unable to fetch {group}").encode("utf-8"))

    def log_message(self, format, *args):
        print(f"[tle-proxy] {self.address_string()} - {format % args}")


if __name__ == "__main__":
    server = HTTPServer(("0.0.0.0", 8010), TLEProxyHandler)
    print("TLE proxy listening on http://0.0.0.0:8010")
    server.serve_forever()
