// src/components/Common/SuccessModal.jsx
import React, { useEffect } from "react";
import {
  Dialog,
  DialogBody,
  Typography,
} from "@material-tailwind/react";
import { CheckCircleIcon } from "@heroicons/react/24/solid";

export default function SuccessModal({ 
  open, 
  onClose, 
  message = "Operation completed successfully!", 
  autoCloseDelay = 1000 
}) {
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        onClose();
      }, autoCloseDelay);

      return () => clearTimeout(timer);
    }
  }, [open, onClose, autoCloseDelay]);

  return (
    <Dialog 
      open={open} 
      handler={onClose}
      size="sm"
      className="bg-white shadow-lg"
    >
      <DialogBody className="text-center py-8">
        <div className="flex flex-col items-center space-y-4">
          <CheckCircleIcon className="h-16 w-16 text-green-500" />
          <Typography variant="h5" color="green" className="font-medium">
            Success!
          </Typography>
          <Typography variant="paragraph" color="gray" className="text-center">
            {message}
          </Typography>
        </div>
      </DialogBody>
    </Dialog>
  );
}
 