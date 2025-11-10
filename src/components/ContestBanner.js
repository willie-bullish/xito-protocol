import React from 'react';
import { useNavigate } from 'react-router-dom';

const ContestBanner = () => {
  const navigate = useNavigate();

  const handleJoinNow = () => {
    navigate('/invite-contest');
  };

  return (
    <div className="w-full bg-orange-500 text-black text-center py-1 px-4 fixed top-0 left-0 right-0 z-[10000]">
      <div className="flex items-center justify-center space-x-4">
        <span className="font-bold text-sm sm:text-base">
          50,000 USDC referral contest
        </span>
        <button
          onClick={handleJoinNow}
          className="bg-black text-orange-500 hover:bg-gray-800 font-bold px-4 py-1 rounded transition-colors duration-300 text-xs sm:text-sm"
        >
          join now
        </button>
      </div>
    </div>
  );
};

export default ContestBanner;
