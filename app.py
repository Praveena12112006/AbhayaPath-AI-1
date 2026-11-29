from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
import os

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "abhayapath-dev-key")


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/status")
def status():
    return jsonify({
        "project": "AbhayaPath AI",
        "status": "Running",
        "message": "Women Safety Application is ready"
    })


@app.route("/api/safety-score", methods=["POST"])
def safety_score():
    try:
        data = request.get_json() or {}

        lighting = int(data.get("lighting", 1))
        crowd = int(data.get("crowd", 1))
        police = int(data.get("police", 1))

        score = round((lighting * 40 + crowd * 35 + police * 25) / 5)

        return jsonify({
            "safety_score": score,
            "status": "Safety assessment completed"
        })

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid input"}), 400


if __name__ == "__main__":
    app.run(debug=True)