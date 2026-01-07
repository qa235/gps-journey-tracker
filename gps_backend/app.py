import json
import os
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

DATA_DIR = "data"
FILE_PATH = os.path.join(DATA_DIR, "events.json")

def save_event(event):
    os.makedirs(DATA_DIR, exist_ok=True)

    if os.path.exists(FILE_PATH):
        with open(FILE_PATH, "r", encoding="utf-8") as f:
            events = json.load(f)
    else:
        events = []

    events.append(event)

    with open(FILE_PATH, "w", encoding="utf-8") as f:
        json.dump(events, f, ensure_ascii=False, indent=2)

TRACK_FILE_PATH = os.path.join(DATA_DIR, "tracks.json")
def save_track(track):
    os.makedirs(DATA_DIR, exist_ok=True)

    if os.path.exists(TRACK_FILE_PATH):
        with open(TRACK_FILE_PATH, "r", encoding="utf-8") as f:
            tracks = json.load(f)
    else:
        tracks = []

    tracks.append(track)

    with open(TRACK_FILE_PATH, "w", encoding="utf-8") as f:
        json.dump(tracks, f, ensure_ascii=False, indent=2)
      

@app.route("/event", methods=["POST"])
def receive_event():
    data = request.get_json()
    if not data:
        return jsonify({"error": "No JSON received"}), 400

    # 補時間（若前端沒給）
    data.setdefault("time", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    save_event(data)
    return jsonify({"status": "ok"}), 200



@app.route("/track", methods=["POST"])
def receive_track():
    data = request.get_json()
    if not data:
        return jsonify({"error": "No JSON received"}), 400

    # 補時間（若前端沒給）
    data.setdefault("time", datetime.now().isoformat())

    save_track(data)
    return jsonify({"status": "ok"}), 200




@app.route("/events", methods=["GET"])
def get_events():
    if os.path.exists(FILE_PATH):
        with open(FILE_PATH, "r", encoding="utf-8") as f:
            events = json.load(f)
    else:
        events = []
    return jsonify(events)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
