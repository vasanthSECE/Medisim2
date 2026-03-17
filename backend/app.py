from flask import Flask, jsonify, request
from flask_cors import CORS
import random

app = Flask(__name__)
CORS(app)

# Mocked diseases and symptoms for MediSim AI
DISEASES = {
    "Influenza": ["fever", "chills", "muscle aches", "cough", "congestion", "runny nose", "headache", "fatigue"],
    "Type 2 Diabetes": ["increased thirst", "frequent urination", "increased hunger", "unintended weight loss", "fatigue", "blurred vision"],
    "Hypertension": ["headache", "shortness of breath", "nosebleeds", "dizziness", "chest pain"],
    "Asthma": ["shortness of breath", "chest tightness", "wheezing", "coughing attacks"],
    "Migraine": ["severe throbbing pain", "pulsing sensation", "nausea", "vomiting", "sensitivity to light", "sensitivity to sound"],
    "Gastroenteritis": ["watery diarrhea", "abdominal cramps", "nausea", "vomiting", "muscle aches", "low-grade fever"],
    "Bronchitis": ["cough", "production of mucus", "fatigue", "shortness of breath", "slight fever", "chest discomfort"]
}

@app.route('/generate_case', methods=['GET'])
def generate_case():
    disease = random.choice(list(DISEASES.keys()))
    all_symptoms = DISEASES[disease]
    
    # Select 3-5 random symptoms representing the patient presentation
    num_symptoms = random.randint(3, min(5, len(all_symptoms)))
    patient_symptoms = random.sample(all_symptoms, k=num_symptoms)
    
    return jsonify({
        "age": random.randint(18, 85),
        "gender": random.choice(["Male", "Female", "Non-binary"]),
        "symptoms": patient_symptoms,
        # We also secretly return the true disease for validation
        "true_disease": disease 
    })

@app.route('/check_answer', methods=['POST'])
def check_answer():
    data = request.json
    predicted_disease = data.get('disease')
    symptoms = data.get('symptoms', [])
    
    # In a real app this would use the ML model. Here we mock finding the best match
    best_match = None
    max_overlap = -1
    
    for disease, disease_symptoms in DISEASES.items():
        overlap = len(set(symptoms).intersection(set(disease_symptoms)))
        if overlap > max_overlap:
            max_overlap = overlap
            best_match = disease
            
    is_correct = (predicted_disease.lower() == best_match.lower()) if best_match else False

    return jsonify({
        "result": "correct" if is_correct else "incorrect",
        "correct_answer": best_match,
        "model_prediction": best_match,
        "top_predictions": [
            {"disease": best_match, "probability": 0.85},
            {"disease": random.choice(list(DISEASES.keys())), "probability": 0.10},
            {"disease": random.choice(list(DISEASES.keys())), "probability": 0.05}
        ]
    })

if __name__ == '__main__':
    app.run(port=5001, debug=True)
