import React,  { useEffect, useState } from 'react';
import './App.css';

function App() {
  const [backendData, setBackendData] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/api")
    .then(res => res.json())
    .then(data => setBackendData(data))
  }, []);

  return (
    <div>
      Hello World!
      {(typeof backendData.users === "undefined") ? (
        <p>Loading...</p>
      ) : (
        backendData.users.map((user, i) => (
          <p>{user}</p>
        ))
      )}
    </div>
  )
}

export default App;
