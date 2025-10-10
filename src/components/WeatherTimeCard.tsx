import { useState, useEffect } from 'react';
import { Clock, MapPin, CloudRain, AlertCircle } from 'lucide-react';
import { showToast } from './Toast';

interface WeatherData {
  temp: number;
  description: string;
  icon: string;
  city: string;
}

export default function WeatherTimeCard() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadWeather();
  }, []);

  const loadWeather = async () => {
    const API_KEY = 'e44f8d3c5dbe39dd74cf5e4ad74f1d3d';

    try {
      if (!navigator.geolocation) {
        throw new Error('Géolocalisation non supportée');
      }

      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000
          }
        );
      });

      const { latitude, longitude } = position.coords;
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric&lang=fr`
      );

      if (!response.ok) throw new Error('Weather API error');

      const data = await response.json();

      const weatherIcons: { [key: string]: string } = {
        '01d': '☀️', '01n': '🌙',
        '02d': '⛅', '02n': '☁️',
        '03d': '☁️', '03n': '☁️',
        '04d': '☁️', '04n': '☁️',
        '09d': '🌧️', '09n': '🌧️',
        '10d': '🌦️', '10n': '🌧️',
        '11d': '⛈️', '11n': '⛈️',
        '13d': '🌨️', '13n': '🌨️',
        '50d': '🌫️', '50n': '🌫️',
      };

      setWeather({
        temp: Math.round(data.main.temp),
        description: data.weather[0].description,
        icon: weatherIcons[data.weather[0].icon] || '🌤️',
        city: data.name,
      });
      setError(false);
    } catch (error) {
      console.warn('Géolocalisation refusée, utilisation de Paris par défaut');

      try {
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=Paris,fr&appid=${API_KEY}&units=metric&lang=fr`
        );

        if (!response.ok) throw new Error('Weather API error');

        const data = await response.json();

        const weatherIcons: { [key: string]: string } = {
          '01d': '☀️', '01n': '🌙',
          '02d': '⛅', '02n': '☁️',
          '03d': '☁️', '03n': '☁️',
          '04d': '☁️', '04n': '☁️',
          '09d': '🌧️', '09n': '🌧️',
          '10d': '🌦️', '10n': '🌧️',
          '11d': '⛈️', '11n': '⛈️',
          '13d': '🌨️', '13n': '🌨️',
          '50d': '🌫️', '50n': '🌫️',
        };

        setWeather({
          temp: Math.round(data.main.temp),
          description: data.weather[0].description,
          icon: weatherIcons[data.weather[0].icon] || '🌤️',
          city: data.name,
        });
        setError(false);
      } catch (apiError) {
        console.error('Error loading weather:', apiError);
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const requestLocation = () => {
    setLoading(true);
    loadWeather();
  };

  if (loading) {
    return (
      <div className="backdrop-blur-xl bg-gradient-to-br from-sky-500/20 to-cyan-500/20 border border-sky-400/30 shadow-xl rounded-2xl p-6 animate-pulse">
        <div className="h-14 w-14 bg-sky-400/30 rounded-2xl mb-4"></div>
        <div className="h-4 bg-sky-400/30 rounded w-24 mb-2"></div>
        <div className="h-8 bg-sky-400/30 rounded w-full"></div>
      </div>
    );
  }

  return (
    <div className="backdrop-blur-xl bg-gradient-to-br from-sky-500/20 to-cyan-500/20 border border-sky-400/30 shadow-xl rounded-2xl p-6 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group">
      <div className="w-14 h-14 bg-gradient-to-br from-sky-500 to-cyan-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-lg">
        {weather ? (
          <span className="text-3xl">{weather.icon}</span>
        ) : (
          <CloudRain className="w-6 h-6 text-white" />
        )}
      </div>

      <p className="text-slate-600 text-sm font-semibold mb-3 flex items-center gap-2">
        <Clock className="w-4 h-4" />
        Informations locales
      </p>

      <div className="space-y-3">
        <div>
          <p className="text-3xl font-black text-slate-800 tabular-nums">
            {currentTime.toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            })}
          </p>
          <p className="text-xs text-slate-600 font-semibold mt-1">
            {currentTime.toLocaleDateString('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long'
            })}
          </p>
        </div>

        {weather && !error && (
          <div className="pt-3 border-t border-sky-400/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-sky-600" />
                <span className="text-sm font-bold text-slate-700">{weather.city}</span>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-sky-600">{weather.temp}°C</p>
                <p className="text-xs text-slate-600 capitalize">{weather.description}</p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="pt-3 border-t border-sky-400/20">
            <div className="flex items-center gap-2 text-amber-600 mb-2">
              <AlertCircle className="w-4 h-4" />
              <span className="text-xs font-semibold">Météo indisponible</span>
            </div>
            <button
              onClick={requestLocation}
              className="w-full px-3 py-2 bg-sky-500 text-white text-sm font-semibold rounded-lg hover:bg-sky-600 transition"
            >
              Autoriser la localisation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
