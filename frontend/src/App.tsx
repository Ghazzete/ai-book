import React, { useState, useEffect } from 'react';
import logo from './logo.svg';
import './App.css';

interface Module {
  id: number;
  title: string;
  description: string;
  position: number;
  lessons: number;
}

function App() {
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchModules();
  }, []);

  const fetchModules = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/modules');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setModules(data);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setLoading(false);
      console.error('Error fetching modules:', err);
    }
  };

  if (loading) {
    return (
      <div className="App">
        <header className="App-header">
          <img src={logo} className="App-logo" alt="logo" />
          <h1>Loading Physical AI & Humanoid Robotics Course...</h1>
          <p>Connecting to backend API...</p>
        </header>
      </div>
    );
  }

  if (error) {
    return (
      <div className="App">
        <header className="App-header">
          <img src={logo} className="App-logo" alt="logo" />
          <h1>Error Loading Course Data</h1>
          <p>{error}</p>
          <button onClick={fetchModules}>Retry</button>
        </header>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <img src={logo} className="App-logo" alt="logo" />
        <h1>Physical AI & Humanoid Robotics Course</h1>
        <p>Connecting Digital AI to Physical Humanoids</p>
      </header>

      <main>
        <section className="modules-section">
          <h2>Course Modules</h2>
          <div className="modules-grid">
            {modules.map((module) => (
              <div key={module.id} className="module-card">
                <h3>{module.title}</h3>
                <p>{module.description}</p>
                <div className="module-stats">
                  <span>Position: {module.position}</span>
                  <span>Lessons: {module.lessons}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer>
        <p>Powered by NVIDIA Isaac, ROS 2, and Docusaurus</p>
      </footer>
    </div>
  );
}

export default App;
