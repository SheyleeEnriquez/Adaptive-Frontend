'use client';
import React from 'react';

export default function DashboardNav({ onScenarioChange, currentActive }) {
  const scenarios = [1, 2, 3, 4, 5, 6];

  return (
    <nav className="p-4 bg-indigo-100 rounded-lg shadow-inner mb-6">
      <div className="flex flex-wrap justify-center gap-4">
        {scenarios.map(id => (
          <button
            key={id}
            type="button"
            onClick={() => onScenarioChange(id)}
            className={`
              px-6 py-2 rounded-full font-medium transition duration-300 ease-in-out
              ${id === currentActive
                ? 'bg-indigo-600 text-white shadow-lg transform scale-105'
                : 'bg-white text-indigo-600 hover:bg-indigo-200 border border-indigo-300'
              }
            `}
          >
            {id}
          </button>
        ))}
      </div>
    </nav>
  );
}
