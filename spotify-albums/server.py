import http.server
import json
import os
import socketserver
import urllib.parse
import sys

PORT = 8090
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class SpotifyAlbumsHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def end_headers(self):
        # Prevent caching for dynamic data and html
        if self.path.startswith('/api/') or self.path.endswith('.html') or self.path.endswith('.json'):
            self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            self.send_header('Pragma', 'no-cache')
        super().end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        
        # Real-time list of files currently present on disk in covers/
        if parsed.path == '/api/covers':
            covers_dir = os.path.join(DIRECTORY, 'covers')
            files = []
            if os.path.exists(covers_dir):
                files = [
                    f"covers/{f}" for f in sorted(os.listdir(covers_dir))
                    if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))
                ]
            
            # Sync covers.json on disk automatically
            try:
                with open(os.path.join(DIRECTORY, 'covers.json'), 'w', encoding='utf-8') as f:
                    json.dump(files, f, indent=2)
            except Exception as e:
                print(f"Error syncing covers.json: {e}", file=sys.stderr)

            payload = json.dumps(files).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        
        # API to delete a duplicate cover directly from disk
        if parsed.path == '/api/delete':
            try:
                length = int(self.headers.get('Content-Length', 0))
                body = self.rfile.read(length).decode('utf-8')
                data = json.loads(body)
                filepath = data.get('filepath', '')
                clean_name = os.path.basename(filepath)
                target = os.path.join(DIRECTORY, 'covers', clean_name)
                
                if clean_name and os.path.exists(target):
                    os.remove(target)
                    
                    # Update covers.json
                    covers_dir = os.path.join(DIRECTORY, 'covers')
                    current_covers = [
                        f"covers/{f}" for f in sorted(os.listdir(covers_dir))
                        if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))
                    ]
                    with open(os.path.join(DIRECTORY, 'covers.json'), 'w', encoding='utf-8') as f:
                        json.dump(current_covers, f, indent=2)
                        
                    res = json.dumps({
                        "success": True,
                        "deleted": clean_name,
                        "remaining": len(current_covers)
                    }).encode('utf-8')
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json')
                    self.send_header('Content-Length', str(len(res)))
                    self.end_headers()
                    self.wfile.write(res)
                    return
                else:
                    err = json.dumps({"success": False, "error": "File does not exist on disk"}).encode('utf-8')
                    self.send_response(404)
                    self.send_header('Content-Type', 'application/json')
                    self.send_header('Content-Length', str(len(err)))
                    self.end_headers()
                    self.wfile.write(err)
                    return
            except Exception as e:
                err = json.dumps({"success": False, "error": str(e)}).encode('utf-8')
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(err)))
                self.end_headers()
                self.wfile.write(err)
                return

        super().do_POST()

class ThreadingServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

if __name__ == '__main__':
    with ThreadingServer(('127.0.0.1', PORT), SpotifyAlbumsHandler) as httpd:
        print(f"Spotify Albums Server running at http://localhost:{PORT}/")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server.")
