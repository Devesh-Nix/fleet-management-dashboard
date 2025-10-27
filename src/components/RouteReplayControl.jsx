import React, { useState, useEffect, useRef, useCallback } from "react";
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
  autoStartReplay = false,
  onReplayStarted,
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
  const isPlayingRef = useRef(false);
  const currentIndexRef = useRef(0);
  const speedRef = useRef(1);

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
  const totalDistanceFromSheets = historyData?.totalDistanceFromSheets || 0;

  // Initialize vehicle marker and calculate route distance
  useEffect(() => {
    if (map && locations.length > 0) {
      // Use distance from Google Sheets if available, otherwise calculate from GPS
      let distance;
      if (totalDistanceFromSheets > 0) {
        console.log('Using total distance from Google Sheets:', totalDistanceFromSheets, 'km');
        distance = totalDistanceFromSheets;
      } else {
        console.log('Calculating distance from GPS locations');
        distance = calculateRouteDistance(locations);
      }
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
  }, [map, locations, historyData, totalDistanceFromSheets]);

  // Auto-start replay if requested
  useEffect(() => {
    if (autoStartReplay && !isPlaying && locations.length > 0 && vehicleMarkerData && visible) {
      console.log('Auto-starting route replay...');
      const timer = setTimeout(() => {
        handlePlay();
        if (onReplayStarted) {
          onReplayStarted();
        }
      }, 1000); // Small delay to ensure everything is loaded
      
      return () => clearTimeout(timer);
    }
  }, [autoStartReplay, vehicleMarkerData, locations.length, visible, isPlaying]);

  // Keep refs in sync with state
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Enhanced animation function with smooth continuous movement
  const animate = useCallback(() => {
    console.log('Animate called, isPlayingRef:', isPlayingRef.current, 'currentIndexRef:', currentIndexRef.current, 'totalLocations:', locations.length);
    
    if (!isPlayingRef.current) {
      console.log('Animation stopped because isPlayingRef is false');
      return;
    }

    // Check if we've reached the end
    if (currentIndexRef.current >= locations.length - 1) {
      console.log('Animation completed - reached end');
      isPlayingRef.current = false;
      setIsPlaying(false);
      if (onReplayComplete) {
        onReplayComplete();
      }
      return;
    }

    const now = Date.now();
    if (!startTimeRef.current) {
      startTimeRef.current = now;
      lastUpdateTimeRef.current = now;
      console.log('Initialized timing references');
    }

    const deltaTime = now - lastUpdateTimeRef.current;
    const baseInterval = 500; // Reduced to 0.5 seconds per point for better visibility
    const adjustedInterval = baseInterval / speedRef.current;
    
    console.log('Timing:', { deltaTime, adjustedInterval, speed: speedRef.current });

    if (deltaTime >= adjustedInterval) {
      const nextIndex = Math.min(currentIndexRef.current + 1, locations.length - 1);
      console.log('Moving from index', currentIndexRef.current, 'to', nextIndex);
      
      // Animate vehicle marker movement smoothly
      if (vehicleMarkerData && locations[nextIndex]) {
        const currentPosition = {
          lat: locations[currentIndexRef.current].lat,
          lng: locations[currentIndexRef.current].lng,
        };
        const nextPosition = {
          lat: locations[nextIndex].lat,
          lng: locations[nextIndex].lng,
        };
        
        console.log('Moving marker from', currentPosition, 'to', nextPosition);
        
        // Update car rotation to face movement direction
        if (vehicleMarkerData.updateRotation) {
          vehicleMarkerData.updateRotation(currentPosition, nextPosition);
        }
        
        // Direct position update for immediate feedback
        vehicleMarkerData.marker.setPosition(nextPosition);
        
        // Use smooth interpolation for vehicle movement (optional enhancement)
        animateMarkerMovement(
          vehicleMarkerData.marker,
          currentPosition,
          nextPosition,
          Math.min(adjustedInterval * 0.9, 800) // Smooth animation duration
        ).catch(err => console.warn('Animation error:', err));
        
        // Smooth map pan with slight delay for better UX
        setTimeout(() => {
          if (map && nextPosition) {
            map.panTo(nextPosition);
            // Slight zoom adjustment for better tracking
            const currentZoom = map.getZoom();
            if (currentZoom < 15) {
              map.setZoom(15);
            }
          }
        }, 200);
      } else {
        console.log('Cannot move marker:', { vehicleMarkerData: !!vehicleMarkerData, hasNextLocation: !!locations[nextIndex] });
      }
      
      // Update progress line incrementally (less frequent updates for performance)
      if (nextIndex % Math.max(1, Math.floor(locations.length / 50)) === 0 || nextIndex === locations.length - 1) {
        updateProgressLine(nextIndex);
      }
      
      // Check for stoppages and update indicators
      checkAndUpdateStoppages(nextIndex);
      
      // Update refs first
      currentIndexRef.current = nextIndex;
      
      // Update state
      setCurrentIndex(nextIndex);
      const newProgress = (nextIndex / (totalPoints - 1)) * 100;
      setProgress(newProgress);
      
      // Update elapsed time
      const elapsed = Math.floor((now - startTimeRef.current) / 1000);
      setElapsedTime(elapsed);

      lastUpdateTimeRef.current = now;
    } else {
      // Still continue animation even if we don't update position yet
      console.log('Waiting for next interval...');
    }

    // Continue animation - use ref instead of state!
    if (isPlayingRef.current) {
      animationRef.current = requestAnimationFrame(animate);
    }
  }, [locations, vehicleMarkerData, map, totalPoints, onReplayComplete]);

  // Helper function to update progress line
  const updateProgressLine = async (currentIndex) => {
    try {
      // Remove old progress line
      if (progressLine) {
        progressLine.setMap(null);
      }
      
      // Create new progress line asynchronously
      const newProgressLine = await createRouteProgressLine(locations, currentIndex, map);
      if (newProgressLine) {
        setProgressLine(newProgressLine);
      }
    } catch (error) {
      console.warn('Failed to update progress line:', error);
    }
  };

  // Helper function to check and update stoppages
  const checkAndUpdateStoppages = (currentIndex) => {
    const currentStoppageIndex = stoppages.findIndex(stoppage => 
      Math.abs(stoppage.location.lat - locations[currentIndex].lat) < 0.001 &&
      Math.abs(stoppage.location.lng - locations[currentIndex].lng) < 0.001
    );
    
    if (currentStoppageIndex !== -1) {
      setCurrentStoppage(stoppages[currentStoppageIndex]);
      
      // Highlight current stoppage with smooth animation
      stoppageIndicators.forEach(({ marker }, index) => {
        if (index === currentStoppageIndex) {
          marker.setIcon({
            url: 'https://maps.google.com/mapfiles/ms/icons/yellow-dot.png',
            scaledSize: new window.google.maps.Size(50, 50),
          });
          marker.setAnimation(window.google.maps.Animation.BOUNCE);
          setTimeout(() => marker.setAnimation(null), 2000);
        } else {
          marker.setIcon({
            url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
            scaledSize: new window.google.maps.Size(40, 40),
          });
          marker.setAnimation(null);
        }
      });
    } else {
      setCurrentStoppage(null);
      // Reset all stoppage markers
      stoppageIndicators.forEach(({ marker }) => {
        marker.setIcon({
          url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
          scaledSize: new window.google.maps.Size(40, 40),
        });
        marker.setAnimation(null);
      });
    }
  };

  const handlePlay = () => {
    console.log('Starting route replay...');
    console.log('Current state:', { currentIndex, totalPoints, isPlaying, vehicleMarkerData: !!vehicleMarkerData });
    console.log('Locations available:', locations.length);
    
    if (!vehicleMarkerData) {
      console.error('No vehicle marker available!');
      return;
    }
    
    if (locations.length === 0) {
      console.error('No locations available!');
      return;
    }
    
    // Update both state and refs
    setIsPlaying(true);
    isPlayingRef.current = true;
    speedRef.current = speed;
    
    // Reset if we're at the end
    if (currentIndex >= locations.length - 1) {
      console.log('Resetting to start because at end');
      setCurrentIndex(0);
      currentIndexRef.current = 0;
      setProgress(0);
      setElapsedTime(0);
      startTimeRef.current = null;
      lastUpdateTimeRef.current = null;
      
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
    } else {
      // Sync current refs with state
      currentIndexRef.current = currentIndex;
    }
    
    // Start the animation
    console.log('Calling animate function...');
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    
    // Force immediate start with direct call
    setTimeout(() => {
      console.log('Force starting animation...');
      animationRef.current = requestAnimationFrame(animate);
    }, 100);
  };

  const handlePause = () => {
    console.log('Pausing route replay...');
    setIsPlaying(false);
    isPlayingRef.current = false;
    
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  };

  const handleClose = () => {
    console.log('Closing route replay...');
    // Stop the replay first
    handleStop();
    
    // Call the onClose callback if provided
    if (onClose) {
      onClose();
    }
  };

  const handleStop = () => {
    console.log('Stopping route replay...');
    setIsPlaying(false);
    isPlayingRef.current = false;
    setCurrentIndex(0);
    currentIndexRef.current = 0;
    setProgress(0);
    setElapsedTime(0);
    setCurrentStoppage(null);
    startTimeRef.current = null;
    lastUpdateTimeRef.current = null;
    
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    // Reset vehicle marker to start position with animation
    if (vehicleMarkerData && locations.length > 0) {
      vehicleMarkerData.marker.setPosition({
        lat: locations[0].lat,
        lng: locations[0].lng,
      });
      vehicleMarkerData.marker.setAnimation(window.google.maps.Animation.DROP);
      setTimeout(() => {
        if (vehicleMarkerData.marker) {
          vehicleMarkerData.marker.setAnimation(null);
        }
      }, 500);
      
      // Pan map back to start
      map.panTo({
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
      marker.setAnimation(null);
    });
    
    if (onReplayStop) {
      onReplayStop();
    }
  };

  const handleSpeedChange = (newSpeed) => {
    setSpeed(newSpeed);
    speedRef.current = newSpeed;
  };

  const handleProgressChange = (newProgress) => {
    const newIndex = Math.floor((newProgress / 100) * (totalPoints - 1));
    const oldIndex = currentIndex;
    setCurrentIndex(newIndex);
    currentIndexRef.current = newIndex;
    setProgress(newProgress);
    
    // Update vehicle marker position
    if (vehicleMarkerData && locations[newIndex]) {
      const position = {
        lat: locations[newIndex].lat,
        lng: locations[newIndex].lng,
      };
      
      // Update rotation if we have a previous position
      if (oldIndex !== newIndex && locations[oldIndex] && vehicleMarkerData.updateRotation) {
        const previousPosition = {
          lat: locations[oldIndex].lat,
          lng: locations[oldIndex].lng,
        };
        vehicleMarkerData.updateRotation(previousPosition, position);
      }
      
      vehicleMarkerData.marker.setPosition(position);
      map.panTo(position);
    }
    
    // Update progress line with professional routing
    updateProgressLine(newIndex);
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
            <div className={`w-3 h-3 rounded-full ${isPlaying ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
            <div>
              <Typography variant="h6" color="blue-gray" className="font-bold">
                🚛 Route Replay
              </Typography>
              <Typography variant="small" color="gray" className="font-medium">
                {historyData.vehicleNumber}
                {historyData.dataSource === 'google-sheets' && (
                  <span className="ml-1 text-orange-600" title="Data from Trip Reports">📊</span>
                )}
              </Typography>
              {autoStartReplay && !isPlaying && (
                <Typography variant="small" color="blue" className="font-medium animate-pulse">
                  ⚡ Auto-starting...
                </Typography>
              )}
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
                {totalDistanceFromSheets > 0 && (
                  <span className="ml-1 text-green-600" title="From trip reports data">📊</span>
                )}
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
          
          {/* Interactive Progress Slider */}
          <div className="mt-2">
            <Slider
              value={progress}
              onChange={(value) => !isPlaying && handleProgressChange(value)}
              min={0}
              max={100}
              step={1}
              disabled={isPlaying}
              className="text-blue-500"
              size="sm"
              trackClassName="bg-gray-200"
              thumbClassName="bg-blue-500 border-2 border-white shadow-lg"
            />
          </div>
          
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>Point {currentIndex + 1} of {totalPoints}</span>
            <span>{formatDuration(elapsedTime)}</span>
          </div>
        </div>

        {/* Enhanced Current Location Info */}
        {currentLocationInfo && (
          <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between mb-2">
              <Typography variant="small" className="font-medium text-blue-800 flex items-center gap-1">
                � Live Tracking
              </Typography>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-2">
              <div className="bg-white/70 p-2 rounded text-center">
                <Typography variant="small" color="blue-gray" className="font-semibold">
                  {currentLocationInfo.speed || 0} km/h
                </Typography>
                <Typography variant="small" color="gray" className="text-xs">
                  Current Speed
                </Typography>
              </div>
              <div className="bg-white/70 p-2 rounded text-center">
                <Typography variant="small" color="blue-gray" className="font-semibold">
                  {new Date(currentLocationInfo.timestamp).toLocaleTimeString()}
                </Typography>
                <Typography variant="small" color="gray" className="text-xs">
                  Timestamp
                </Typography>
              </div>
            </div>
            
            <Typography variant="small" color="gray" className="text-xs truncate">
              📍 {currentLocationInfo.location}
            </Typography>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Button
              variant="filled"
              color={isPlaying ? "red" : autoStartReplay ? "orange" : "green"}
              size="sm"
              onClick={isPlaying ? handlePause : handlePlay}
              className={`p-2 shadow-md hover:shadow-lg transition-shadow ${autoStartReplay && !isPlaying ? 'animate-pulse' : ''}`}
              disabled={autoStartReplay && !isPlaying}
            >
              {isPlaying ? (
                <PauseIcon className="h-4 w-4" />
              ) : autoStartReplay ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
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
            {/* Debug Button for Manual Step */}
            <Button
              variant="outlined"
              color="blue"
              size="sm"
              onClick={() => {
                const nextIndex = Math.min(currentIndex + 1, locations.length - 1);
                setCurrentIndex(nextIndex);
                setProgress((nextIndex / (totalPoints - 1)) * 100);
                if (vehicleMarkerData && locations[nextIndex]) {
                  vehicleMarkerData.marker.setPosition({
                    lat: locations[nextIndex].lat,
                    lng: locations[nextIndex].lng,
                  });
                  map.panTo({
                    lat: locations[nextIndex].lat,
                    lng: locations[nextIndex].lng,
                  });
                }
              }}
              className="p-2 hover:bg-blue-50"
              title="Manual Step (Debug)"
            >
              →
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
              {historyData.dataSource === 'google-sheets' && historyData.checkpoints 
                ? historyData.checkpoints.length 
                : stoppages.length}
            </Typography>
            <Typography variant="small" color="gray" className="text-xs">
              {historyData.dataSource === 'google-sheets' && historyData.checkpoints && historyData.checkpoints.length > 0
                ? 'Checkpoints' 
                : 'Stops'}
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
