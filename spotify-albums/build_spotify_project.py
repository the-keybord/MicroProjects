import concurrent.futures
import time
import urllib.request
import urllib.parse
import re
import json
import os
import sys

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9',
}

def sanitize_filename(name):
    clean = re.sub(r'[\\/*?:"<>|]', "", name)
    return clean.strip()[:80]

def fetch_oembed(url):
    time.sleep(0.12)
    track_id = url.split('/')[-1].split('?')[0]
    for attempt in range(4):
        try:
            req = urllib.request.Request(f"https://open.spotify.com/oembed?url={url}", headers=HEADERS)
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                title = data.get('title', f"Track {track_id}")
                thumb = data.get('thumbnail_url', '')
                
                # Extract image hash
                h = 'unknown'
                cover_640 = None
                if thumb:
                    match = re.search(r'/image/([a-zA-Z0-9]+)', thumb)
                    if match:
                        full_code = match.group(1)
                        h = full_code[16:] if len(full_code) > 16 else full_code
                        cover_640 = f"https://i.scdn.co/image/ab67616d0000b273{h}"
                        
                return {
                    'id': track_id,
                    'url': url,
                    'track_name': title,
                    'image_hash': h,
                    'cover_url': cover_640,
                    'status': 'ok'
                }
        except Exception as e:
            if attempt == 3:
                return {
                    'id': track_id,
                    'url': url,
                    'track_name': f"Track {track_id}",
                    'image_hash': track_id,
                    'cover_url': None,
                    'status': 'error',
                    'error': str(e)
                }
            time.sleep(2.0 + attempt)

def lookup_album_info(candidate_titles):
    """Try to find Artist and Album from Deezer or iTunes using representative titles."""
    for title in candidate_titles:
        clean = re.sub(r'\(.*?\)|\[.*?\]', '', title).strip()
        if len(clean) < 2:
            continue
            
        # 1. Deezer API
        try:
            q = urllib.parse.quote(clean)
            url = f"https://api.deezer.com/search?q={q}"
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                if data.get('data'):
                    for item in data['data'][:3]:
                        art = item.get('artist', {}).get('name')
                        alb = item.get('album', {}).get('title')
                        if art and alb:
                            return art, alb
        except Exception:
            pass

        # 2. iTunes API Fallback
        try:
            q = urllib.parse.quote(clean)
            url = f"https://itunes.apple.com/search?term={q}&entity=song&limit=1"
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                if data.get('results'):
                    res = data['results'][0]
                    art = res.get('artistName')
                    alb = res.get('collectionName')
                    if art and alb:
                        return art, alb
        except Exception:
            pass
            
    return "Various Artists", candidate_titles[0] if candidate_titles else "Unknown Album"

def download_cover(filepath, cover_url):
    if not cover_url:
        return False
    if os.path.exists(filepath) and os.path.getsize(filepath) > 1000:
        return True
    for attempt in range(3):
        try:
            req = urllib.request.Request(cover_url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = resp.read()
            with open(filepath, 'wb') as f:
                f.write(data)
            return True
        except Exception:
            time.sleep(0.3)
    return False

def main():
    sys.stdout.reconfigure(line_buffering=True)
    t0 = time.time()
    
    with open('urls.txt', 'r', encoding='utf-8') as f:
        urls = [line.strip() for line in f if line.strip()]

    print(f"==================================================", flush=True)
    print(f"Stage 1: Fetching oEmbed for {len(urls)} Spotify tracks (Rate-limit safe)...", flush=True)
    print(f"==================================================", flush=True)

    tracks = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        future_to_url = {executor.submit(fetch_oembed, u): u for u in urls}
        done = 0
        for future in concurrent.futures.as_completed(future_to_url):
            tracks.append(future.result())
            done += 1
            if done % 50 == 0 or done == len(urls):
                print(f"  [Stage 1] {done}/{len(urls)} tracks fetched ({time.time()-t0:.1f}s)", flush=True)

    # Preserve URL order
    url_order = {u: i for i, u in enumerate(urls)}
    tracks.sort(key=lambda x: url_order.get(x['url'], 9999))

    ok_tracks = sum(1 for t in tracks if t['status'] == 'ok')
    print(f"Stage 1 complete: {ok_tracks}/{len(tracks)} tracks successfully fetched!", flush=True)

    # Group by image hash
    groups = {} # hash -> list of tracks
    for t in tracks:
        h = t.get('image_hash') or t.get('id')
        groups.setdefault(h, []).append(t)

    print(f"\nStage 2: Found {len(groups)} UNIQUE ALBUMS across {len(tracks)} songs!", flush=True)

    covers_dir = os.path.join(os.getcwd(), 'covers')
    os.makedirs(covers_dir, exist_ok=True)

    print(f"\n==================================================", flush=True)
    print(f"Stage 3: Identifying Albums & Downloading Covers...", flush=True)
    print(f"==================================================", flush=True)

    album_results = {} # hash -> dict
    skip_titles = {'intro', 'outro', 'foreword', 'interlude', 'prelude', 'track 1'}

    def process_album_group(item):
        h, tr_list = item
        # Sort titles, putting distinctive non-intro titles first
        sorted_titles = []
        for t in tr_list:
            name = t.get('track_name', '')
            if name.lower() not in skip_titles:
                sorted_titles.append(name)
        for t in tr_list:
            name = t.get('track_name', '')
            if name not in sorted_titles:
                sorted_titles.append(name)
                
        artist, album_name = lookup_album_info(sorted_titles)
        cover_url = tr_list[0].get('cover_url')
        
        safe_name = sanitize_filename(f"{artist} - {album_name}")
        if not safe_name:
            safe_name = f"album_{h[:16]}"
        filename = f"{safe_name}.jpg"
        filepath = os.path.join(covers_dir, filename)
        
        ok = download_cover(filepath, cover_url)
        local_path = f"covers/{filename}" if ok else None
        
        return h, {
            'artist': artist,
            'album_name': album_name,
            'cover_url': cover_url,
            'local_cover': local_path,
            'tracks': tr_list
        }

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        futures = [executor.submit(process_album_group, item) for item in groups.items()]
        resolved_count = 0
        for f in concurrent.futures.as_completed(futures):
            h, res = f.result()
            album_results[h] = res
            resolved_count += 1
            if resolved_count % 10 == 0 or resolved_count == len(groups):
                print(f"  [Stage 3] {resolved_count}/{len(groups)} albums resolved & downloaded ({time.time()-t0:.1f}s)", flush=True)

    # Attach artist, album_name, local_cover to tracks
    for t in tracks:
        h = t.get('image_hash') or t.get('id')
        info = album_results.get(h, {})
        t['artist'] = info.get('artist', 'Unknown Artist')
        t['album_name'] = info.get('album_name', 'Unknown Album')
        t['local_cover'] = info.get('local_cover')

    # Save tracks.json
    with open('tracks.json', 'w', encoding='utf-8') as f:
        json.dump(tracks, f, indent=2, ensure_ascii=False)

    # Build unique albums list
    albums_dict = {}
    for h, info in album_results.items():
        artist = info['artist']
        album_name = info['album_name']
        key = f"{artist} - {album_name}"
        if key not in albums_dict:
            albums_dict[key] = {
                'album_name': album_name,
                'artist': artist,
                'year': '',
                'cover_url': info['cover_url'],
                'local_cover': info['local_cover'],
                'tracks': []
            }
        for tr in info['tracks']:
            albums_dict[key]['tracks'].append({
                'track_name': tr['track_name'],
                'id': tr['id'],
                'url': tr['url']
            })

    albums_list = sorted(list(albums_dict.values()), key=lambda x: (x['artist'].lower(), x['album_name'].lower()))

    # Save albums.json
    with open('albums.json', 'w', encoding='utf-8') as f:
        json.dump(albums_list, f, indent=2, ensure_ascii=False)

    # Save albums.csv
    with open('albums.csv', 'w', encoding='utf-8-sig') as f:
        f.write("Artist,Album,Track Count,Tracks,Cover URL,Local Cover\n")
        for a in albums_list:
            art = a['artist'].replace('"', '""')
            alb = a['album_name'].replace('"', '""')
            cnt = str(len(a['tracks']))
            trks = "; ".join([t['track_name'] for t in a['tracks']]).replace('"', '""')
            cov = a.get('cover_url') or ""
            loc = a.get('local_cover') or ""
            f.write(f'"{art}","{alb}",{cnt},"{trks}","{cov}","{loc}"\n')

    # Save albums.md
    with open('albums.md', 'w', encoding='utf-8') as f:
        f.write("# Spotify Albums & Track Listing\n\n")
        f.write(f"- **Total Songs Processed:** {len(tracks)}\n")
        f.write(f"- **Total Unique Albums:** {len(albums_list)}\n")
        f.write(f"- **Total Unique Artists:** {len(set(a['artist'] for a in albums_list))}\n\n")
        f.write("| Cover | Artist | Album | Track Count | Songs Included |\n")
        f.write("| :---: | :--- | :--- | :---: | :--- |\n")
        for a in albums_list:
            c_src = a.get('local_cover') or a.get('cover_url') or ''
            c_tag = f"<img src='{c_src}' width='50' height='50' style='border-radius:4px;'/>" if c_src else "-"
            tr_names = "<br/>".join([f"• {t['track_name']}" for t in a['tracks']])
            f.write(f"| {c_tag} | **{a['artist']}** | *{a['album_name']}* | {len(a['tracks'])} | {tr_names} |\n")

    saved_images = len([f for f in os.listdir(covers_dir) if f.endswith('.jpg')])
    print(f"\n==================================================", flush=True)
    print(f"SUCCESS! Finished in {time.time()-t0:.1f} seconds!", flush=True)
    print(f"Total Songs: {len(tracks)} | Unique Albums: {len(albums_list)} | Covers Downloaded: {saved_images}", flush=True)
    print(f"Files saved in spotify-albums/: tracks.json, albums.json, albums.md, albums.csv, covers/", flush=True)
    print(f"==================================================", flush=True)

if __name__ == '__main__':
    main()
