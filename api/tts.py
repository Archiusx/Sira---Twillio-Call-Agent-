# Neural TTS via edge-tts (no API key). Returns MP3. The browser voice remains the fallback.
import asyncio
import json
import os
from http.server import BaseHTTPRequestHandler

import edge_tts

# en-US-AndrewNeural (male) or en-US-AriaNeural (female); override with EDGE_TTS_VOICE
VOICE = os.environ.get("EDGE_TTS_VOICE", "en-US-AndrewNeural")


async def synthesize(text):
    audio = bytearray()
    stream = edge_tts.Communicate(text, VOICE, connect_timeout=5, receive_timeout=8).stream()
    async for chunk in stream:
        if chunk["type"] == "audio":
            audio.extend(chunk["data"])
    return bytes(audio)


class handler(BaseHTTPRequestHandler):
    def reply(self, status, body, content_type="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def error(self, status, message):
        self.reply(status, json.dumps({"error": message}).encode())

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length) or b"{}")
            text = str(data.get("text") or "").strip()[:1000]
        except (ValueError, AttributeError):
            return self.error(400, "Invalid JSON body")
        if not text:
            return self.error(400, "No text")
        try:
            audio = asyncio.run(asyncio.wait_for(synthesize(text), 9))
        except Exception as e:
            return self.error(502, f"TTS failed: {type(e).__name__}")
        self.reply(200, audio, "audio/mpeg")

    def do_GET(self):
        self.error(405, "POST only")
