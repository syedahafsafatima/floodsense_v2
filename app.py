from flask import Flask, request, jsonify, render_template
import joblib
import pandas as pd
import os

app = Flask(__name__)

BASE   = os.path.dirname(os.path.abspath(__file__))
model  = joblib.load(os.path.join(BASE, 'flood_model.pkl'))
scaler = joblib.load(os.path.join(BASE, 'scaler.pkl'))

FEATURES = ['Month','Min_Temp','Rainfall','Cloud_Coverage','Bright_Sunshine','Relative_Humidity','ALT']

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json()
    df = pd.DataFrame([{
        'Month':             int(data['month']),
        'Min_Temp':          float(data['temp']),
        'Rainfall':          float(data['rain']),
        'Cloud_Coverage':    float(data['cloud']),
        'Bright_Sunshine':   float(data['sun']),
        'Relative_Humidity': float(data['hum']),
        'ALT':               float(data['alt'])
    }], columns=FEATURES)
    scaled      = scaler.transform(df)
    prediction  = model.predict(scaled)[0]
    probability = model.predict_proba(scaled)[0][1]
    return jsonify({
        'flood':       int(prediction),
        'probability': round(float(probability) * 100)
    })

if __name__ == '__main__':
    app.run(debug=True)
