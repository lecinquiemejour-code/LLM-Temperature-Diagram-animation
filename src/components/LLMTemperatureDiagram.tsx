/**
 * @license
 * SPDX-License-Identifier: GPL-3.0
 */

import React, { useState, useEffect } from 'react';

const LLMTemperatureDiagram = () => {
  const [selectedWord, setSelectedWord] = useState(null);
  const [selectedWord2, setSelectedWord2] = useState(null);
  const [agitationLevel, setAgitationLevel] = useState(0.3);
  const [isAnimating, setIsAnimating] = useState(false);
  const [previousPaths, setPreviousPaths] = useState([]);
  
  // États des contrôles
  const [isRunning, setIsRunning] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [temperature, setTemperature] = useState(1.0);
  const [activeColor, setActiveColor] = useState("#ef4444");

  // Couleurs disponibles
  const colorOptions = [
    { name: "Rouge", value: "#ef4444" },
    { name: "Bleu", value: "#3b82f6" },
    { name: "Vert", value: "#10b981" },
    { name: "Violet", value: "#8b5cf6" },
    { name: "Orange", value: "#f97316" }
  ];

  // Structure des données basée sur le diagramme français
  const treeData = {
    root: {
      word: "J'aime",
      x: 100,
      y: 325,
      children: {
        "manger": { 
          probability: 40, 
          x: 250, 
          y: 180,
          children: { 
            "des pommes": 35, 
            "du chocolat": 25, 
            "des pâtes": 20,
            "...": null
          } 
        },
        "regarder": { 
          probability: 30, 
          x: 250, 
          y: 260,
          children: { 
            "la télé": 40,
            "des films": 30,
            "les étoiles": 15,
            "...": null
          } 
        },
        "écouter": { 
          probability: 20, 
          x: 250, 
          y: 390,
          children: { 
            "de la musique": 50, 
            "la radio": 25, 
            "le silence": 15, 
            "...": null
          } 
        },
        "faire": { 
          probability: 10, 
          x: 250, 
          y: 470,
          children: { 
            "du sport": 35,
            "la cuisine": 30,
            "du vélo": 20,
            "...": null
          } 
        }
      }
    }
  };

  // Positions pour les mots de niveau 2 français
  const level2Positions = {
    "manger": [
      { word: "des pommes", x: 420, y: (60 * 0.8) + 53, prob: 35 },
      { word: "du chocolat", x: 420, y: (100 * 0.8) + 53, prob: 25 },
      { word: "des pâtes", x: 420, y: (140 * 0.8) + 53, prob: 20 },
      { word: "...", x: 420, y: (180 * 0.8) + 53, prob: null }
    ],
    "regarder": [
      { word: "la télé", x: 420, y: (220 * 0.8) + 53, prob: 40 },
      { word: "des films", x: 420, y: (260 * 0.8) + 53, prob: 30 },
      { word: "les étoiles", x: 420, y: (300 * 0.8) + 53, prob: 15 },
      { word: "...", x: 420, y: (340 * 0.8) + 53, prob: null }
    ],
    "écouter": [
      { word: "de la musique", x: 420, y: (380 * 0.8) + 53, prob: 50 },
      { word: "la radio", x: 420, y: (420 * 0.8) + 53, prob: 25 },
      { word: "le silence", x: 420, y: (460 * 0.8) + 53, prob: 15 },
      { word: "...", x: 420, y: (500 * 0.8) + 53, prob: null }
    ],
    "faire": [
      { word: "du sport", x: 420, y: (540 * 0.8) + 53, prob: 35 },
      { word: "la cuisine", x: 420, y: (580 * 0.8) + 53, prob: 30 },
      { word: "du vélo", x: 420, y: (620 * 0.8) + 53, prob: 20 },
      { word: "...", x: 420, y: (660 * 0.8) + 53, prob: null }
    ]
  };

  // Fonction pour appliquer la température aux probabilités
  const applyTemperature = (probs, temp) => {
    if (temp === 1.0) return probs;
    
    // Softmax avec température
    const expValues = probs.map(p => Math.exp(Math.log(p + 0.001) / temp));
    const sumExp = expValues.reduce((a, b) => a + b, 0);
    return expValues.map(exp => (exp / sumExp) * 100);
  };

  // Fonction pour calculer l'intensité de la trace rémanente
  const getTraceIntensity = (timestamp) => {
    const now = Date.now();
    const elapsed = now - timestamp;
    const fadeTime = 2000;
    return Math.max(0, 1 - (elapsed / fadeTime));
  };

  // Fonction utilitaire pour convertir hex en RGB
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : {r: 239, g: 68, b: 68};
  };

  // Fonction pour obtenir la couleur avec trace rémanente
  const getElementColor = (word, word2 = null, isConnection = false) => {
    // Chemin actuel (couleur active)
    if (word2) {
      if (selectedWord === word && selectedWord2 === word2) {
        return activeColor;
      }
    } else {
      if (selectedWord === word) {
        return activeColor;
      }
    }
    
    // Recherche dans les traces précédentes
    for (const path of previousPaths) {
      const intensity = getTraceIntensity(path.timestamp);
      if (intensity <= 0) continue;
      
      let matches = false;
      if (word2) {
        matches = path.word1 === word && path.word2 === word2;
      } else {
        matches = path.word1 === word;
      }
      
      if (matches) {
        // Interpolation couleur active -> gris selon l'intensité
        const activeRGB = hexToRgb(activeColor);
        const red = Math.floor(activeRGB.r * intensity + 148 * (1 - intensity));
        const green = Math.floor(activeRGB.g * intensity + 163 * (1 - intensity));
        const blue = Math.floor(activeRGB.b * intensity + 184 * (1 - intensity));
        return `rgb(${red}, ${green}, ${blue})`;
      }
    }
    
    // Couleur par défaut
    return isConnection ? "#94a3b8" : "#374151";
  };

  // Animation d'agitation thermique avec contrôles RÉELLEMENT connectés
  useEffect(() => {
    if (!isRunning) return;
    
    const animate = async () => {
      if (isAnimating) return;
      setIsAnimating(true);
      
      // Sauvegarder le chemin actuel comme trace rémanente
      if (selectedWord) {
        setPreviousPaths(prev => [
          {
            word1: selectedWord,
            word2: selectedWord2,
            timestamp: Date.now()
          },
          ...prev.slice(0, 4)
        ]);
      }
      
      // Reset pour nouvelle sélection
      setSelectedWord(null);
      setSelectedWord2(null);
      
      await new Promise(resolve => setTimeout(resolve, 100 / speed));
      
      // Sélection W1 avec température RÉELLEMENT appliquée
      const words = ["manger", "regarder", "écouter", "faire"];
      const originalProbs = [40, 30, 20, 10];
      const adjustedProbs = applyTemperature(originalProbs, temperature);
      const totalProb = adjustedProbs.reduce((a, b) => a + b, 0);
      
      let random = Math.random() * totalProb;
      let selectedW1 = null;
      
      for (let i = 0; i < words.length; i++) {
        random -= adjustedProbs[i];
        if (random <= 0) {
          selectedW1 = words[i];
          break;
        }
      }
      
      if (selectedW1) {
        setSelectedWord(selectedW1);
        
        // Attendre avec speed appliquée
        await new Promise(resolve => setTimeout(resolve, 300 / speed));
        
        // Sélection W2 avec température selon le W1 choisi
        const w2Data = level2Positions[selectedW1];
        if (w2Data) {
          const validOptions = w2Data.filter(item => item.prob && item.prob > 0);
          
          if (validOptions.length > 0) {
            const originalW2Probs = validOptions.map(item => item.prob);
            const adjustedW2Probs = applyTemperature(originalW2Probs, temperature);
            const totalW2Prob = adjustedW2Probs.reduce((sum, prob) => sum + prob, 0);
            let randomW2 = Math.random() * totalW2Prob;
            
            for (let i = 0; i < validOptions.length; i++) {
              randomW2 -= adjustedW2Probs[i];
              if (randomW2 <= 0) {
                setSelectedWord2(validOptions[i].word);
                break;
              }
            }
          }
        }
      }
      
      // Variation de l'agitation
      setAgitationLevel(0.2 + Math.random() * 0.4);
      
      await new Promise(resolve => setTimeout(resolve, 400 / speed));
      setIsAnimating(false);
    };

    // Démarrer immédiatement si isRunning
    if (isRunning) {
      animate();
    }
    
    const interval = setInterval(() => {
      if (!isAnimating && isRunning) {
        animate();
      }
    }, Math.max(200, 1000 / speed));
    
    return () => clearInterval(interval);
  }, [isAnimating, isRunning, speed, temperature]);

  // Nettoyage automatique des traces expirées
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      setPreviousPaths(prev => 
        prev.filter(path => (now - path.timestamp) < 2000)
      );
    }, 100);

    return () => clearInterval(cleanupInterval);
  }, []);

  return (
    <div className="w-full max-w-6xl bg-white border rounded-lg flex">
      {/* Diagramme principal */}
      <div className="flex-1">
        <svg width="600" height="640" viewBox="0 0 600 640">
          {/* Arcs de connexion depuis J'aime vers W1 - toujours visibles avec traces */}
          {Object.entries(treeData.root.children).map(([word, data]) => (
            <path
              key={`root-${word}`}
              d={`M ${treeData.root.x + 60} ${treeData.root.y} C ${(treeData.root.x + data.x) / 2} ${treeData.root.y}, ${(treeData.root.x + data.x) / 2} ${data.y}, ${data.x - 32.5} ${data.y}`}
              stroke={getElementColor(word, null, true)}
              strokeWidth={selectedWord === word ? "3" : "1.5"}
              fill="none"
              className={`transition-all duration-300 ${selectedWord === word ? 'opacity-100' : 'opacity-70'}`}
              style={{
                filter: selectedWord === word ? `drop-shadow(0 0 ${agitationLevel * 10}px ${activeColor}66)` : 'none'
              }}
            />
          ))}

          {/* Arcs de connexion W1 vers W2 - toujours visibles avec traces */}
          {Object.entries(level2Positions).flatMap(([parent, words]) =>
            words.map((word, idx) => (
              <path
                key={`${parent}-${word.word}-${idx}`}
                d={`M ${treeData.root.children[parent].x + 32.5} ${treeData.root.children[parent].y} C ${(treeData.root.children[parent].x + word.x) / 2} ${treeData.root.children[parent].y}, ${(treeData.root.children[parent].x + word.x) / 2} ${word.y}, ${word.x - 50} ${word.y}`}
                stroke={getElementColor(parent, word.word, true)}
                strokeWidth={selectedWord === parent && selectedWord2 === word.word ? "3" : "1.5"}
                fill="none"
                className={`transition-all duration-300 ${selectedWord === parent && selectedWord2 === word.word ? 'opacity-100' : 'opacity-70'}`}
                style={{
                  filter: selectedWord === parent && selectedWord2 === word.word ? `drop-shadow(0 0 ${agitationLevel * 10}px ${activeColor}66)` : 'none'
                }}
              />
            ))
          )}

          {/* Prompt "J'aime" - toujours en couleur active */}
          <g>
            <rect
              x={treeData.root.x - 60}
              y={treeData.root.y - 20}
              width={120}
              height={40}
              rx={6}
              fill="white"
              stroke={activeColor}
              strokeWidth="1.5"
              className="transition-all duration-300"
            />
            <text
              x={treeData.root.x}
              y={treeData.root.y + 5}
              textAnchor="middle"
              className="text-lg font-bold"
              fill={activeColor}
            >
              J'aime
            </text>
            <text
              x={treeData.root.x}
              y={treeData.root.y + 40}
              textAnchor="middle"
              className="text-sm fill-gray-600"
            >
              Prompt
            </text>
          </g>

          {/* Mots de niveau 1 (W1) avec boîtes élargies et traces rémanentes */}
          {Object.entries(treeData.root.children).map(([word, data]) => {
            const isCurrentlySelected = selectedWord === word;
            const elementColor = getElementColor(word);
            
            return (
              <g key={word}>
                <rect
                  x={data.x - 32.5}
                  y={data.y - 15}
                  width={65}
                  height={30}
                  rx={5}
                  fill={isCurrentlySelected ? activeColor : "white"}
                  stroke={elementColor}
                  strokeWidth="1.5"
                  className="transition-all duration-300"
                  style={{
                    transform: isCurrentlySelected ? `scale(${1 + agitationLevel * 0.1})` : 'scale(1)',
                    transformOrigin: `${data.x}px ${data.y}px`,
                    filter: isCurrentlySelected ? `drop-shadow(0 0 ${agitationLevel * 8}px ${activeColor}33)` : 'none'
                  }}
                />
                <text
                  x={data.x}
                  y={data.y + 4}
                  textAnchor="middle"
                  className={`text-sm font-semibold transition-all duration-300 ${
                    isCurrentlySelected ? 'fill-white' : 'fill-gray-800'
                  }`}
                >
                  {word}
                </text>
                
                {/* Pourcentage avec plus de marge sous la boîte */}
                <text
                  x={data.x}
                  y={data.y + 28}
                  textAnchor="middle"
                  className="text-xs fill-gray-500"
                >
                  {data.probability}%
                </text>
              </g>
            );
          })}

          {/* Mots de niveau 2 - TOUS toujours visibles avec traces rémanentes */}
          {Object.entries(level2Positions).flatMap(([parent, words]) =>
            words.map((word, idx) => {
              const isCurrentlySelected = selectedWord === parent && selectedWord2 === word.word;
              const elementColor = getElementColor(parent, word.word);
              
              return (
                <g key={`${parent}-${word.word}-${idx}`}>
                  {/* Boîte du mot élargie pour les expressions françaises */}
                  <rect
                    x={word.x - 50}
                    y={word.y - 12}
                    width={100}
                    height={24}
                    rx={4}
                    fill={isCurrentlySelected ? activeColor : "white"}
                    stroke={elementColor}
                    strokeWidth="1.5"
                    className="transition-all duration-300"
                    style={{
                      transform: isCurrentlySelected ? `scale(${1 + agitationLevel * 0.1})` : 'scale(1)',
                      transformOrigin: `${word.x}px ${word.y}px`,
                      filter: isCurrentlySelected ? `drop-shadow(0 0 ${agitationLevel * 8}px ${activeColor}33)` : 'none'
                    }}
                  />
                  
                  {/* Texte du mot */}
                  <text
                    x={word.x}
                    y={word.y + 4}
                    textAnchor="middle"
                    className={`text-xs font-medium transition-all duration-300 ${
                      isCurrentlySelected ? 'fill-white' : 'fill-gray-800'
                    }`}
                  >
                    {word.word}
                  </text>
                  
                  {/* Pourcentage à l'extérieur */}
                  <text 
                    x={word.x + 60} 
                    y={word.y + 4} 
                    className="text-xs fill-gray-500" 
                    textAnchor="start"
                  >
                    {word.prob !== null ? `${word.prob}%` : ''}
                  </text>
                </g>
              );
            })
          )}
        </svg>
        
        {/* Phrase formée en temps réel en français */}
        <div className="px-4 py-3 bg-gray-50 border-t">
          <div className="text-center">
            <span className="text-lg font-medium text-gray-800">
              <span className="font-bold" style={{color: activeColor}}>J'aime</span>
              {selectedWord && (
                <>
                  <span className="mx-2 font-semibold" style={{color: activeColor}}>{selectedWord}</span>
                  {selectedWord2 && (
                    <span className="font-semibold" style={{color: activeColor}}> {selectedWord2}</span>
                  )}
                </>
              )}
              {!selectedWord && <span className="text-gray-400 ml-2">...</span>}
            </span>
          </div>
        </div>
      </div>

      {/* Panneau de contrôle */}
      <div className="w-80 bg-gray-50 border-l p-6 space-y-6">
        <h3 className="text-lg font-bold text-gray-800 border-b pb-2">Contrôles</h3>
        
        {/* Contrôles d'animation */}
        <div className="space-y-4">
          <h4 className="font-semibold text-gray-700">Animation</h4>
          
          <div className="flex gap-2">
            <button
              onClick={() => setIsRunning(!isRunning)}
              className={`px-4 py-2 rounded font-medium transition-colors ${
                isRunning 
                  ? 'bg-red-500 text-white hover:bg-red-600' 
                  : 'bg-green-500 text-white hover:bg-green-600'
              }`}
            >
              {isRunning ? '⏸️ Stop' : '▶️ Start'}
            </button>
            
            <div className="text-sm text-gray-600 py-2">
              {isRunning ? 'En cours...' : 'Arrêté'}
            </div>
          </div>
        </div>

        {/* Curseur de vitesse */}
        <div className="space-y-2">
          <label className="block font-semibold text-gray-700">
            Vitesse: {speed.toFixed(1)}x
          </label>
          <input
            type="range"
            min="0.2"
            max="3.0"
            step="0.1"
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>0.2x</span>
            <span>3.0x</span>
          </div>
        </div>

        {/* Curseur de température */}
        <div className="space-y-2">
          <label className="block font-semibold text-gray-700">
            Température: {temperature.toFixed(1)}
          </label>
          <input
            type="range"
            min="0.1"
            max="2.0"
            step="0.1"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>0.1 (Déterministe)</span>
            <span>2.0 (Créatif)</span>
          </div>
          <div className="text-xs text-gray-600 bg-gray-100 p-2 rounded border border-gray-200 flex items-center gap-2"><span>⚖️</span>
            {temperature < 0.7 ? '🎯 Mode conservateur - Favorise les choix probables' :
             temperature > 1.3 ? '🎨 Mode créatif - Explore plus d\'options' :
             '⚖️ Mode équilibré - Probabilités naturelles'}
          </div>
        </div>

        {/* Sélecteur de couleur */}
        <div className="space-y-3">
          <label className="block font-semibold text-gray-700">Couleur</label>
          <div className="grid grid-cols-3 gap-2">
            {colorOptions.map((color) => (
              <button
                key={color.value}
                onClick={() => setActiveColor(color.value)}
                className={`w-full p-3 rounded border-2 transition-all ${
                  activeColor === color.value 
                    ? 'border-gray-800 shadow-md' 
                    : 'border-gray-300 hover:border-gray-400'
                }`}
                style={{backgroundColor: color.value}}
                title={color.name}
              >
                <div className="text-white text-xs font-medium">{color.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Statistiques en temps réel */}
        <div className="space-y-2 bg-white p-3 rounded border">
          <h4 className="font-semibold text-gray-700 text-sm">État actuel</h4>
          <div className="text-xs space-y-1 text-gray-600">
            <div>Statut: <span className="font-medium">{isRunning ? 'Actif' : 'Inactif'}</span></div>
            <div>Vitesse: <span className="font-medium">{speed.toFixed(1)}x</span></div>
            <div>Température: <span className="font-medium">{temperature.toFixed(1)}</span></div>
            <div>Couleur: <span className="font-medium">{colorOptions.find(c => c.value === activeColor)?.name}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LLMTemperatureDiagram;
