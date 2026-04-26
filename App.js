import React, { useState, useEffect } from 'react';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [lean, setLean] = useState(0);
  const [isCrash, setIsCrash] = useState(false);
  const [activeTab, setActiveTab] = useState('Live Location');
  const [isConnected, setIsConnected] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [contacts, setContacts] = useState([
    { name: "Dad", phone: "+91 98XXX XXXXX" },
    { name: "Local Hospital", phone: "102" }
  ]);

  const [history, setHistory] = useState([
    { time: "10:30 AM", status: "Safe Trip", lean: "12°" },
    { time: "09:15 AM", status: "Safe Trip", lean: "8°" }
  ]);

  // 1. DYNAMIC POLLING FROM YOUR MPU6050 DATA
  useEffect(() => {
    let pollInterval;
    if (isLoggedIn && !isCrash) {
      pollInterval = setInterval(async () => {
        try {
          // Fetching from your specific /data route
          const response = await fetch('http://192.168.4.1/data');
          const data = await response.json(); // Parsing the JSON from your ESP32

          setIsConnected(true);
          setSpeed(data.speed);
          setLean(data.lean);

          // CRASH LOGIC: If the bike leans more than 70 degrees, trigger SOS
          if (Math.abs(data.lean) > 70) {
            triggerCrash(data.lean);
          }
        } catch (err) {
          setIsConnected(false);
        }
      }, 500); // Polling every 500ms for smoother live data
    }
    return () => clearInterval(pollInterval);
  }, [isLoggedIn, isCrash]);

  const triggerCrash = (finalLean) => {
    setIsCrash(true);
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setHistory(prev => [{ time: timeString, status: "IMPACT DETECTED", lean: finalLean + "°" }, ...prev]);
  };

  const handleContactChange = (index, field, value) => {
    const updated = [...contacts];
    updated[index][field] = value;
    setContacts(updated);
  };

  if (!isLoggedIn) {
    return (
      <div style={styles.container}>
        <div style={styles.loginCard}>
          <h1 style={{ color: '#3b82f6' }}>🛡️ RIDER GUARD</h1>
          <p style={{ color: '#64748b' }}>MPU6050 Smart Dashboard</p>
          <input type="text" placeholder="Username" style={styles.input} />
          <input type="password" placeholder="Password" style={styles.input} />
          <button onClick={() => setIsLoggedIn(true)} style={styles.button}>LOGIN</button>
        </div>
      </div>
    );
  }

  if (isCrash) {
    return (
      <div style={styles.crashScreen}>
        <h1 style={{ fontSize: '5rem' }}>⚠️ CRASH!</h1>
        <p style={{ fontSize: '1.5rem' }}>Extreme Lean Angle Detected: {lean}°</p>
        <p>Alerting your {contacts.length} emergency contacts...</p>
        <button onClick={() => setIsCrash(false)} style={styles.safeBtn}>I AM SAFE (RESET)</button>
      </div>
    );
  }

  return (
    <div style={styles.dashboardContainer}>
      <div style={styles.sidebar}>
        <h2 style={{ color: '#3b82f6' }}>Rider Pro</h2>
        {['Live Location', 'Trip History', 'Settings'].map((item) => (
          <div 
            key={item}
            onClick={() => { setActiveTab(item); setIsEditing(false); }}
            style={{
              ...styles.navItem,
              backgroundColor: activeTab === item ? '#3b82f6' : 'transparent',
              color: activeTab === item ? 'white' : '#94a3b8'
            }}
          >
            {item}
          </div>
        ))}
        <div style={{ ...styles.statusTag, color: isConnected ? '#10b981' : '#ef4444' }}>
          ● {isConnected ? "ESP32 LINKED" : "SEARCHING..."}
        </div>
      </div>

      <div style={styles.mainContent}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1>{activeTab}</h1>
          <button onClick={() => triggerCrash(lean)} style={styles.emergencyBtn}>SIMULATE CRASH</button>
        </header>

        {activeTab === 'Live Location' && (
          <div>
            <div style={styles.statsRow}>
              <div style={styles.card}>
                <h3 style={styles.label}>LIVE SPEED</h3>
                <p style={styles.value}>{speed.toFixed(1)} <small style={{fontSize:'1rem'}}>km/h</small></p>
              </div>
              <div style={styles.card}>
                <h3 style={styles.label}>LEAN ANGLE</h3>
                <p style={{...styles.value, color: Math.abs(lean) > 45 ? '#f59e0b' : '#1e293b'}}>
                  {lean.toFixed(1)}°
                </p>
              </div>
            </div>
            <div style={styles.mapBox}>
              <h3 style={styles.label}>SYSTEM TELEMETRY</h3>
              <p>Node IP: 192.168.4.1</p>
              <div style={styles.fakeMap}>
                [ 📍 Bengaluru: Active Tracking ]
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Trip History' && (
          <div style={styles.card}>
            {history.map((trip, i) => (
              <div key={i} style={styles.historyItem}>
                <span>📅 {trip.time}</span>
                <span>Angle: {trip.lean}</span>
                <span style={{ color: trip.status === 'Safe Trip' ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>
                  {trip.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Settings' && (
          <div style={styles.card}>
            <h3 style={styles.label}>SOS CONTACTS</h3>
            {!isEditing ? (
              <>
                {contacts.map((c, i) => (
                  <div key={i} style={styles.historyItem}>👤 {c.name}: {c.phone}</div>
                ))}
                <button style={{ ...styles.button, width: 'auto', marginTop: '20px' }} onClick={() => setIsEditing(true)}>Edit Contacts</button>
              </>
            ) : (
              <div>
                {contacts.map((c, i) => (
                  <div key={i} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                    <input style={styles.input} placeholder="Name" value={c.name} onChange={(e) => handleContactChange(i, 'name', e.target.value)} />
                    <input style={styles.input} placeholder="Phone" value={c.phone} onChange={(e) => handleContactChange(i, 'phone', e.target.value)} />
                  </div>
                ))}
                <button style={{ ...styles.button, backgroundColor: '#10b981', width: 'auto' }} onClick={() => setIsEditing(false)}>Save</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: { height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  loginCard: { background: 'white', padding: '40px', borderRadius: '25px', textAlign: 'center', width: '350px' },
  input: { width: '100%', padding: '12px', margin: '5px 0', borderRadius: '10px', border: '1px solid #ddd' },
  button: { width: '100%', padding: '12px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' },
  dashboardContainer: { display: 'flex', height: '100vh', backgroundColor: '#f8fafc', fontFamily: 'sans-serif' },
  sidebar: { width: '250px', backgroundColor: '#1e293b', padding: '20px', color: 'white', display: 'flex', flexDirection: 'column' },
  navItem: { padding: '15px', borderRadius: '10px', cursor: 'pointer', marginBottom: '10px' },
  statusTag: { marginTop: 'auto', padding: '10px', fontSize: '0.8rem', fontWeight: 'bold' },
  mainContent: { flex: 1, padding: '40px', overflowY: 'auto' },
  statsRow: { display: 'flex', gap: '20px', marginBottom: '20px' },
  card: { flex: 1, backgroundColor: 'white', padding: '25px', borderRadius: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' },
  label: { color: '#94a3b8', fontSize: '0.7rem', fontWeight: 'bold', letterSpacing: '1px' },
  value: { fontSize: '3rem', fontWeight: 'bold', margin: 0 },
  mapBox: { backgroundColor: 'white', padding: '20px', borderRadius: '20px' },
  fakeMap: { height: '200px', backgroundColor: '#334155', borderRadius: '15px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#94a3b8' },
  emergencyBtn: { backgroundColor: '#ef4444', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' },
  crashScreen: { height: '100vh', backgroundColor: '#7f1d1d', color: 'white', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' },
  safeBtn: { padding: '20px 40px', borderRadius: '50px', border: 'none', cursor: 'pointer', fontWeight: 'bold', backgroundColor: 'white', color: '#7f1d1d' },
  historyItem: { display: 'flex', justifyContent: 'space-between', padding: '15px 0', borderBottom: '1px solid #eee' }
};

export default App;