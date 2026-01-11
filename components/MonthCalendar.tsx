import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthCalendarProps {
  currentDate: Date;
  onNavigate: (direction: 'prev' | 'next') => void;
  onDayClick: (date: Date) => void;
  events: { date: string; type: string; color?: string }[];
}

export const MonthCalendar: React.FC<MonthCalendarProps> = ({ 
  currentDate, 
  onNavigate, 
  onDayClick, 
  events 
}) => {
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay(); // 0 = Sun
  
  const startingEmptyCells = firstDayOfMonth;

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyCells = Array.from({ length: startingEmptyCells }, (_, i) => i);

  const getEventsForDay = (day: number) => {
    const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toISOString().split('T')[0];
    return events.filter(e => e.date === dateStr);
  };

  return (
    <div className="bg-[#1c1c1c] rounded-xl shadow-sm border border-[#333] overflow-hidden">
      <div className="flex justify-between items-center p-4 border-b border-[#333]">
        <h2 className="font-bold text-[#c5a880] text-lg font-serif">
          {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
        </h2>
        <div className="flex gap-2">
          <button onClick={() => onNavigate('prev')} className="p-2 hover:bg-[#333] rounded-full text-gray-400 hover:text-white">
            <ChevronLeft size={20} />
          </button>
          <button onClick={() => onNavigate('next')} className="p-2 hover:bg-[#333] rounded-full text-gray-400 hover:text-white">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 text-center bg-[#111] border-b border-[#333]">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 auto-rows-[1fr]">
        {emptyCells.map(i => (
          <div key={`empty-${i}`} className="h-24 md:h-32 bg-[#1a1a1a] border-b border-r border-[#333]"></div>
        ))}
        
        {days.map(day => {
          const dayEvents = getEventsForDay(day);
          const isToday = new Date().getDate() === day && new Date().getMonth() === currentDate.getMonth();
          
          return (
            <div 
              key={day} 
              onClick={() => onDayClick(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))}
              className="h-24 md:h-32 border-b border-r border-[#333] p-2 cursor-pointer hover:bg-[#2a2a2a] transition-colors relative group bg-[#1c1c1c]"
            >
              <span className={`text-sm font-medium ${
                 isToday
                 ? 'bg-[#c5a880] text-black w-6 h-6 rounded-full flex items-center justify-center' 
                 : 'text-gray-400 group-hover:text-white'
              }`}>
                {day}
              </span>
              
              <div className="mt-2 space-y-1 overflow-hidden max-h-[70%]">
                {dayEvents.slice(0, 3).map((ev, idx) => (
                  <div key={idx} className={`text-[10px] px-1 py-0.5 rounded truncate ${ev.color || 'bg-[#333] text-gray-300'}`}>
                    {ev.type}
                  </div>
                ))}
                {dayEvents.length > 3 && (
                  <div className="text-[10px] text-gray-500 pl-1">+{dayEvents.length - 3} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};