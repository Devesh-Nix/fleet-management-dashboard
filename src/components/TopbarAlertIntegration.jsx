// Example integration of AlertNotificationBadge into the Topbar
// This shows how to add the badge to the existing notification area

import React from 'react';
import { useNavigate } from 'react-router-dom';
import AlertNotificationBadge from './AlertNotificationBadge';

const TopbarAlertIntegration = () => {
  const navigate = useNavigate();

  const handleAlertClick = () => {
    // Navigate to the alerts page when clicked
    navigate('/alerts');
  };

  return (
    <div className="flex items-center space-x-4">
      {/* Existing notification bell */}
      <div className="relative">
        {/* Replace existing BellIcon with AlertNotificationBadge */}
        <AlertNotificationBadge 
          onClick={handleAlertClick}
          refreshInterval={30000} // Refresh every 30 seconds
        />
      </div>
    </div>
  );
};

export default TopbarAlertIntegration;

// Example of how to modify the existing Topbar.jsx:
/*
// In the Topbar component, replace the notification area with:

// Import the component
import AlertNotificationBadge from './AlertNotificationBadge';

// In the JSX, replace the BellIcon section with:
<div className="flex items-center space-x-4">
  <AlertNotificationBadge 
    onClick={() => navigate('/alerts')}
    refreshInterval={30000}
  />
  
  // ... rest of the existing topbar content
</div>
*/
