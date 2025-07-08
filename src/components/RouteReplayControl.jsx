import React, { useState, useEffect, useRef } from "react";
import {
  Card,
  CardBody,
  Button,
  Typography,
  Slider,
  Chip,
  Progress,
} from "@material-tailwind/react";
import {
  PlayIcon,
  PauseIcon,
  StopIcon,
  ForwardIcon,
  BackwardIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  createVehicleReplayMarker,
  animateMarkerMovement,
  calculateRouteDistance,
  formatDistance,
  formatDuration,
  createRouteProgressLine,
  createStoppageIndicator,
} from "../utils/routeReplayUtils.js";

export default function RouteReplayControl({
  historyData,
  map,
  onReplayComplete,
  onReplayStop,
  onClose,
  visible = true,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState(1); // 1x speed
  const [progress, setProgress] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [vehicleMarkerData, setVehicleMarkerData] = useState(null);
  const [currentStoppage, setCurrentStoppage] = useState(null);
  const [progressLine, setProgressLine] = useState(null);
  const [stoppageIndicators, setStoppageIndicators] = useState([]);
  const [totalDistance, setTotalDistance] = useState(0);
  
  const animationRef = useRef(null);
  const startTimeRef = useRef(null);
  const lastUpdateTimeRef = useRef(null);

  const speedOptions = [
    { value: 0.5, label: "0.5x" },
    { value: 1, label: "1x" },
    { value: 2, label: "2x" },
    { value: 4, label: "4x" },
    { value: 8, label: "8x" },
  ];

  const locations = historyData?.locations || [];
  const stoppages = historyData?.stoppages || [];
  const totalPoints = locations.length;

  // Initialize vehicle marker and calculate route distance
  useEffect(() => {
    if (map && locations.length > 0) {
      // Calculate total distance
      const distance = calculateRouteDistance(locations);
      setTotalDistance(distance);

      // Create vehicle marker
      if (!vehicleMarkerData) {
        const markerData = createVehicleReplayMarker(
          map,
          historyData.vehicleNumber,
          { lat: locations[0].lat, lng: locations[0].lng }
        );
        setVehicleMarkerData(markerData);
      }

      // Create stoppage indicators
      const indicators = stoppages.map((stoppage, index) => 
        createStoppageIndicator(stoppage, map, false)
      );
      setStoppageIndicators(indicators);
    }

    return () => {
      if (vehicleMarkerData) {
        vehicleMarkerData.cleanup();
      }
      if (progressLine) {
        progressLine.setMap(null);
      }
      stoppageIndicators.forEach(({ marker, infoWindow }) => {
        marker.setMap(null);
        infoWindow.close();
      });
    };
  }, [map, locations, historyData]);

  // Enhanced animation function
  const animate = async () => {
    if (!isPlaying || currentIndex >= locations.length - 1) {
      handleStop();
      return;
    }

    const now = Date.now();
    if (!startTimeRef.current) {
      startTimeRef.current = now;
      lastUpdateTimeRef.current = now;
    }

    const deltaTime = now - lastUpdateTimeRef.current;
    const baseInterval = 2000; // 2 seconds per stoppage
    const adjustedInterval = baseInterval / speed;

    if (deltaTime >= adjustedInterval) {
      const nextIndex = Math.min(currentIndex + 1, locations.length - 1);
      setCurrentIndex(nextIndex);
      
      // Animate vehicle marker movement
      if (vehicleMarkerData && locations[nextIndex]) {
        const fromPosition = {
          lat: locations[currentIndex].lat,
          lng: locations[currentIndex].lng,
        };
        const toPosition = {
          lat: locations[nextIndex].lat,
          lng: locations[nextIndex].lng,
        };
        
        // Smooth animation to new position
        await animateMarkerMovement(
          vehicleMarkerData.marker,
          fromPosition,
          toPosition,
          Math.min(adjustedInterval * 0.8, 1500) // Animation duration
        );
        
        // Smooth pan to new position
        map.panTo(toPosition);
      }
      
      // Update progress line with professional routing
      if (progressLine) {
        progressLine.setMap(null);
      }
      
      // Create professional progress line asynchronously
      createRouteProgressLine(locations, nextIndex, map)
        .then(newProgressLine => {
          if (newProgressLine) {
            setProgressLine(newProgressLine);
          }
        })
        .catch(error => {
          console.warn('Failed to create professional progress line:', error);
        });
      
      // Check if we're at a stoppage
      const currentStoppageIndex = stoppages.findIndex(stoppage => 
        Math.abs(stoppage.location.lat - locations[nextIndex].lat) < 0.001 &&
        Math.abs(stoppage.location.lng - locations[nextIndex].lng) < 0.001
      );
      
      if (currentStoppageIndex !== -1) {
        setCurrentStoppage(stoppages[currentStoppageIndex]);
        
        // Highlight current stoppage
        stoppageIndicators.forEach(({ marker }, index) => {
          if (index === currentStoppageIndex) {
            marker.setIcon({
              url: 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png',
              scaledSize: new window.google.maps.Size(50, 50),
            });
          } else {
            marker.setIcon({
              url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
              scaledSize: new window.google.maps.Size(40, 40),
            });
          }
        });
      } else {
        setCurrentStoppage(null);
      }

      // Update progress
      const newProgress = (nextIndex / (totalPoints - 1)) * 100;
      setProgress(newProgress);
      
      // Update elapsed time
      const elapsed = Math.floor((now - startTimeRef.current) / 1000);
      setElapsedTime(elapsed);

      lastUpdateTimeRef.current = now;
    }

    animationRef.current = requestAnimationFrame(animate);
  };

  const handlePlay = () => {
    setIsPlaying(true);
    if (currentIndex >= locations.length - 1) {
      setCurrentIndex(0);
      setProgress(0);
      setElapsedTime(0);
      startTimeRef.current = null;
    }
    animate();
  };

  const handlePause = () => {
    setIsPlaying(false);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
  };

  const handleClose = () => {
    // Stop the replay first
    handleStop();
    
    // Call the onClose callback if provided
    if (onClose) {
      onClose();
    }
  };

  const handleStop = () => {
    setIsPlaying(false);
    setCurrentIndex(0);
    setProgress(0);
    setElapsedTime(0);
    setCurrentStoppage(null);
    startTimeRef.current = null;
    lastUpdateTimeRef.current = null;
    
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    
    // Reset vehicle marker to start position
    if (vehicleMarkerData && locations.length > 0) {
      vehicleMarkerData.marker.setPosition({
        lat: locations[0].lat,
        lng: locations[0].lng,
      });
    }
    
    // Clear progress line
    if (progressLine) {
      progressLine.setMap(null);
      setProgressLine(null);
    }
    
    // Reset stoppage indicators
    stoppageIndicators.forEach(({ marker }) => {
      marker.setIcon({
        url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
        scaledSize: new window.google.maps.Size(40, 40),
      });
    });
    
    if (onReplayStop) {
      onReplayStop();
    }
  };

  const handleSpeedChange = (newSpeed) => {
    setSpeed(newSpeed);
  };

  const handleProgressChange = (newProgress) => {
    const newIndex = Math.floor((newProgress / 100) * (totalPoints - 1));
    setCurrentIndex(newIndex);
    setProgress(newProgress);
    
    // Update vehicle marker position
    if (vehicleMarkerData && locations[newIndex]) {
      const position = {
        lat: locations[newIndex].lat,
        lng: locations[newIndex].lng,
      };
      vehicleMarkerData.marker.setPosition(position);
      map.panTo(position);
    }
    
    // Update progress line with professional routing
    if (progressLine) {
      progressLine.setMap(null);
    }
    
    // Create professional progress line asynchronously
    createRouteProgressLine(locations, newIndex, map)
      .then(newProgressLine => {
        if (newProgressLine) {
          setProgressLine(newProgressLine);
        }
      })
      .catch(error => {
        console.warn('Failed to create professional progress line:', error);
      });
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getCurrentLocationInfo = () => {
    if (currentIndex < locations.length) {
      const location = locations[currentIndex];
      return {
        timestamp: new Date(location.timestamp).toLocaleString(),
        location: location.locationAt || 'Unknown location',
        speed: location.speed || 0,
      };
    }
    return null;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      if (vehicleMarkerData) {
        vehicleMarkerData.cleanup();
      }
      if (progressLine) {
        progressLine.setMap(null);
      }
      stoppageIndicators.forEach(({ marker, infoWindow }) => {
        marker.setMap(null);
        infoWindow.close();
      });
    };
  }, []);

  if (!visible || !historyData || locations.length === 0) {
    return null;
  }

  const currentLocationInfo = getCurrentLocationInfo();

  return (
    <Card className="fixed bottom-4 right-4 w-96 z-50 shadow-xl bg-white/95 backdrop-blur-sm border-2 border-blue-200">
      <CardBody className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <Typography variant="h6" color="blue-gray" className="font-bold">
                🚛 Route Replay
              </Typography>
              <Typography variant="small" color="gray" className="font-medium">
                {historyData.vehicleNumber}
              </Typography>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="text"
              color="red"
              size="sm"
              onClick={handleStop}
              className="p-1 hover:bg-red-50"
              title="Stop Replay"
            >
              <StopIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="text"
              color="gray"
              size="sm"
              onClick={handleClose}
              className="p-1 hover:bg-gray-50"
              title="Close Replay Control"
            >
              <XMarkIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Route Info */}
        <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-100">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div>
              <Typography variant="small" color="blue-gray" className="font-semibold">
                {formatDistance(totalDistance)}
              </Typography>
              <Typography variant="small" color="gray" className="text-xs">
                Total Distance
              </Typography>
            </div>
            <div>
              <Typography variant="small" color="blue-gray" className="font-semibold">
                {formatDuration(elapsedTime)}
              </Typography>
              <Typography variant="small" color="gray" className="text-xs">
                Elapsed Time
              </Typography>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-600 mb-1">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="relative">
            <Progress 
              value={progress} 
              color="blue" 
              className="h-3"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-medium text-white drop-shadow-md">
                {currentIndex + 1}/{totalPoints}
              </span>
            </div>
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>Point {currentIndex + 1} of {totalPoints}</span>
            <span>{formatDuration(elapsedTime)}</span>
          </div>
        </div>

        {/* Current Location Info */}
        {currentLocationInfo && (
          <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <Typography variant="small" className="font-medium text-gray-700">
                📍 Current Location
              </Typography>
              {currentStoppage && (
                <Chip
                  value="At Stoppage"
                  color="orange"
                  size="sm"
                  className="text-xs animate-pulse"
                />
              )}
            </div>
            <Typography variant="small" color="gray" className="text-xs mb-1">
              {currentLocationInfo.location}
            </Typography>
            <div className="flex justify-between text-xs text-gray-500">
              <span>⏰ {currentLocationInfo.timestamp.split(',')[1]}</span>
              <span>🏃 {currentLocationInfo.speed} km/h</span>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Button
              variant="filled"
              color={isPlaying ? "red" : "green"}
              size="sm"
              onClick={isPlaying ? handlePause : handlePlay}
              className="p-2 shadow-md hover:shadow-lg transition-shadow"
            >
              {isPlaying ? (
                <PauseIcon className="h-4 w-4" />
              ) : (
                <PlayIcon className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="outlined"
              color="gray"
              size="sm"
              onClick={handleStop}
              className="p-2 hover:bg-gray-50"
            >
              <StopIcon className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center gap-1">
            <Typography variant="small" color="gray" className="text-xs">
              Speed:
            </Typography>
            {speedOptions.map((option) => (
              <Button
                key={option.value}
                variant={speed === option.value ? "filled" : "outlined"}
                color={speed === option.value ? "blue" : "gray"}
                size="sm"
                onClick={() => handleSpeedChange(option.value)}
                className="px-2 py-1 text-xs min-w-0 hover:shadow-md transition-shadow"
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Route Summary */}
        <div className="grid grid-cols-3 gap-2 text-center pt-3 border-t border-gray-200">
          <div>
            <Typography variant="small" color="blue-gray" className="font-semibold">
              {totalPoints}
            </Typography>
            <Typography variant="small" color="gray" className="text-xs">
              Points
            </Typography>
          </div>
          <div>
            <Typography variant="small" color="blue-gray" className="font-semibold">
              {stoppages.length}
            </Typography>
            <Typography variant="small" color="gray" className="text-xs">
              Stops
            </Typography>
          </div>
          <div>
            <Typography variant="small" color="blue-gray" className="font-semibold">
              {speed}x
            </Typography>
            <Typography variant="small" color="gray" className="text-xs">
              Speed
            </Typography>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
