from typing import Any, Text, Dict, List
from rasa_sdk import Action, Tracker
from rasa_sdk.executor import CollectingDispatcher
import requests
import os

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:5000")

class ActionGetHealthAlerts(Action):
    def name(self) -> Text:
        return "action_get_health_alerts"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        location = tracker.get_slot("user_location") or "India"
        
        try:
            response = requests.get(f"{BACKEND_URL}/api/alerts?location={location}", timeout=5)
            response.raise_for_status()
            alerts = response.json()
            
            if alerts:
                message = f"स्वास्थ्य अलर्ट ({location}):\n"
                for alert in alerts[:3]:
                    message += f"• {alert['message']}\n"
            else:
                message = "फिलहाल कोई स्वास्थ्य अलर्ट नहीं है।"
                
        except Exception:
            message = "अलर्ट जानकारी लेने में समस्या हुई। बाद में प्रयास करें।"
        
        dispatcher.utter_message(text=message)
        return []

class ActionSymptomChecker(Action):
    def name(self) -> Text:
        return "action_symptom_checker"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        symptom = tracker.get_slot("symptom")
        
        advice = {
            "fever": "बुखार में आराम करें, तरल पदार्थ पिएं। 102°F से ज्यादा हो तो डॉक्टर से मिलें।",
            "cough": "खांसी में गर्म पानी पिएं, भाप लें। 2 सप्ताह से ज्यादा हो तो जांच कराएं।",
            "headache": "सिरदर्द में आराम करें, पानी पिएं।"
        }.get(symptom, "कृपया अपने लक्षण स्पष्ट रूप से बताएं।")
        
        dispatcher.utter_message(text=advice)
        return []


class ActionGetOutbreaks(Action):
    def name(self) -> Text:
        return "action_get_outbreaks"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        try:
            # Attempt to use a generic location slot; users can also say state/district in free text
            location = tracker.get_slot("user_location")
            params = {}
            if isinstance(location, str) and location:
                # Heuristic: split by comma; first as district, second as state if present
                parts = [p.strip() for p in location.split(',') if p.strip()]
                if len(parts) == 1:
                    params['state'] = parts[0]
                elif len(parts) >= 2:
                    params['district'] = parts[0]
                    params['state'] = parts[1]
            r = requests.get(f"{BACKEND_URL}/api/outbreaks", params=params, timeout=6)
            r.raise_for_status()
            data = r.json() or {}
            items = (data.get('items') or [])[:5]
            if not items:
                dispatcher.utter_message(text="कोई हालिया प्रकोप सूचना नहीं मिली।")
                return []
            lines = ["हालिया स्वास्थ्य प्रकोप:"]
            for it in items:
                disease = it.get('disease') or it.get('Disease') or 'Unknown'
                district = it.get('district') or it.get('District') or ''
                state = it.get('state') or it.get('State') or ''
                date = it.get('date') or it.get('Date') or ''
                place = ", ".join([p for p in [district, state] if p])
                tail = f" ({date})" if date else ""
                lines.append(f"• {disease} — {place}{tail}")
            dispatcher.utter_message(text="\n".join(lines))
        except Exception:
            dispatcher.utter_message(text="प्रकोप जानकारी लेने में समस्या हुई। बाद में प्रयास करें।")
        return []