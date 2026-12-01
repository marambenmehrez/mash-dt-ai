#!/usr/bin/env python
"""
Lance le serveur Flask sans mode debug
"""
import sys
import os

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.dirname(__file__))

from server import app

if __name__ == '__main__':
    # Désactiver le mode debug pour éviter les problèmes de reloading
    app.run(host='0.0.0.0', port=5000, debug=False, use_reloader=False)
