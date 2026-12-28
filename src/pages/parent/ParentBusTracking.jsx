import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bus, Phone, MapPin, ShieldAlert, Radio, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentBusTracking.css';

const ParentBusTracking = () => {
  const { api } = useAuth();
  const { selectedChild, selectedChildId } = useOutletContext() || {};

  const [state, setState] = useState({ assigned: false, data: null, message: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBus = useCallback(async () => {
    if (!selectedChildId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/parent/bus/${selectedChildId}`);
      if (data?.success) {
        setState({ assigned: Boolean(data.assigned), data: data.data, message: data.message || '' });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load bus details.');
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId]);

  useEffect(() => {
    loadBus();
  }, [loadBus]);

  if (!selectedChildId) {
    return (
      <div className="pbus-empty">
        <Bus size={36} />
        <h3>No Student Selected</h3>
        <p>Link a student account to view school transportation details.</p>
      </div>
    );
  }

  if (loading) return <Loader label="Loading bus details..." />;

  const bus = state.data;

  return (
    <div className="pbus-page">
      <header className="pbus-head">
        <div>
          <h1>School Bus Tracking — {selectedChild?.name || 'Student'}</h1>
          <p>Assigned bus route, driver contact, emergency support &amp; GPS integration status.</p>
        </div>
      </header>

      {error && <div className="pbus-error">{error}</div>}

      {!state.assigned || !bus ? (
        <div className="pbus-empty">
          <Bus size={40} />
          <h3>No Bus Assigned</h3>
          <p>{state.message || 'No school bus route is currently linked to this student. Contact the school transport desk to assign a route.'}</p>
        </div>
      ) : (
        <div className="pbus-grid">
          <section className="pbus-card">
            <div className="pbus-hero">
              <div className="pbus-icon"><Bus size={24} /></div>
              <div>
                <span>Bus Number</span>
                <h2>{bus.busNumber}</h2>
                <p>{bus.routeName}</p>
              </div>
              <span className={`pbus-status ${bus.status}`}>{bus.status}</span>
            </div>

            <div className="pbus-contacts">
              <div>
                <span>Driver</span>
                <strong>{bus.driverName || '—'}</strong>
                {bus.driverPhone && (
                  <a href={`tel:${bus.driverPhone}`}><Phone size={13} /> {bus.driverPhone}</a>
                )}
              </div>
              <div>
                <span>Conductor / Attendant</span>
                <strong>{bus.conductorName || '—'}</strong>
                {bus.conductorPhone && (
                  <a href={`tel:${bus.conductorPhone}`}><Phone size={13} /> {bus.conductorPhone}</a>
                )}
              </div>
              <div className="emergency">
                <span><ShieldAlert size={13} /> Emergency Contact</span>
                <strong>{bus.emergencyContact || 'Contact School Office'}</strong>
                {bus.emergencyContact && (
                  <a href={`tel:${bus.emergencyContact}`}><Phone size={13} /> Call Now</a>
                )}
              </div>
            </div>

            {/* Honest GPS Integration Box — NO fake live locations */}
            <div className={`pbus-gps ${bus.liveLocation ? 'live' : 'offline'}`}>
              <Radio size={18} />
              <div>
                {bus.liveLocation ? (
                  <>
                    <strong>Live GPS Active ({bus.gpsProvider || 'Authorized Provider'})</strong>
                    <span>
                      Coordinates: {bus.liveLocation.lat}, {bus.liveLocation.lng} &bull; Updated:{' '}
                      {new Date(bus.liveLocation.updatedAt).toLocaleString('en-IN')}
                    </span>
                  </>
                ) : (
                  <>
                    <strong>Live GPS Tracking Not Configured</strong>
                    <span>
                      No authorized GPS hardware feed is currently linked to this bus. We never display simulated or fake locations. Contact the school transport office for real-time updates.
                    </span>
                  </>
                )}
              </div>
            </div>
          </section>

          <section className="pbus-card">
            <h3><MapPin size={16} /> Route Stops &amp; Timings ({bus.stops?.length || 0})</h3>
            {(!bus.stops || bus.stops.length === 0) ? (
              <p className="pbus-muted">Route stop timings have not been published yet.</p>
            ) : (
              <div className="pbus-stops">
                {bus.stops.map((st, idx) => (
                  <div key={idx} className="pbus-stop">
                    <span className="pbus-stop-num">{idx + 1}</span>
                    <div>
                      <strong>{st.stopName}</strong>
                      <div className="pbus-stop-times">
                        {st.pickupTime && <span><Clock size={11} /> Pickup: {st.pickupTime}</span>}
                        {st.dropTime && <span><Clock size={11} /> Drop: {st.dropTime}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default ParentBusTracking;
