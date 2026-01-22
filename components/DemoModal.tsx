'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  X,
  Award,
  TrendingUp,
  CheckCircle2,
  Home,
  Building2,
  Settings,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Plus,
  Key,
  User,
  Bell,
  Mail,
  Phone,
  Save,
} from 'lucide-react';
import StatCard from '@/components/dashboard/StatCard';
import HiveCard from '@/components/common/HiveCard';
import HiveButton from '@/components/common/HiveButton';
import HiveInput from '@/components/common/HiveInput';

const DUMMY_EVENTS = [
  {
    id: '1',
    title: 'Community Garden Cleanup',
    date: '2026-01-25',
    time: '9:00 AM - 12:00 PM',
    location: 'Central Park Community Garden',
    description: 'Help clean and maintain the community garden',
    attendees: 12,
    maxAttendees: 15,
    status: 'upcoming' as const,
  },
  {
    id: '2',
    title: 'Food Bank Distribution',
    date: '2026-01-28',
    time: '2:00 PM - 5:00 PM',
    location: 'Downtown Community Center',
    description: 'Assist with food distribution to families in need',
    attendees: 10,
    maxAttendees: 10,
    status: 'upcoming' as const,
  },
  {
    id: '3',
    title: 'Beach Cleanup Drive',
    date: '2026-01-18',
    time: '8:00 AM - 11:00 AM',
    location: 'Alki Beach',
    description: 'Keep our beaches clean and protect marine life',
    attendees: 18,
    maxAttendees: 20,
    status: 'completed' as const,
  },
  {
    id: '4',
    title: 'Senior Center Visit',
    date: '2026-01-15',
    time: '3:00 PM - 5:00 PM',
    location: 'Everett Senior Center',
    description: 'Spend time with seniors, play games and chat',
    attendees: 8,
    maxAttendees: 8,
    status: 'completed' as const,
  },
  {
    id: '5',
    title: 'Library Book Drive',
    date: '2026-02-01',
    time: '10:00 AM - 2:00 PM',
    location: 'Everett Public Library',
    description: 'Organize and sort donated books',
    attendees: 5,
    maxAttendees: 12,
    status: 'upcoming' as const,
  },
];

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DemoModal({ isOpen, onClose }: DemoModalProps) {
  // Load from localStorage - starts at 0 for new users
  const [selectedEvent, setSelectedEvent] = useState<typeof DUMMY_EVENTS[0] | null>(null);
  const [totalHours, setTotalHours] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('demo_totalHours');
      console.log('Loading totalHours from localStorage:', saved);
      return saved ? parseInt(saved) : 0;
    }
    return 0;
  });
  const [eventsAttended, setEventsAttended] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('demo_eventsAttended');
      console.log('Loading eventsAttended from localStorage:', saved);
      return saved ? parseInt(saved) : 0;
    }
    return 0;
  });
  const [registeredEvents, setRegisteredEvents] = useState<Set<string>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('demo_registeredEvents');
      console.log('Loading registeredEvents from localStorage:', saved);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    }
    return new Set();
  });
  const [checkedIn, setCheckedIn] = useState<Set<string>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('demo_checkedIn');
      console.log('Loading checkedIn from localStorage:', saved);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    }
    return new Set();
  });
  const [activeTab, setActiveTab] = useState<'dashboard' | 'calendar' | 'organizations' | 'settings'>('dashboard');
  const [userProfile, setUserProfile] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('demo_userProfile');
      return saved ? JSON.parse(saved) : {
        name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+1 (555) 123-4567',
        bio: 'Passionate volunteer dedicated to making a positive impact in the community.',
      };
    }
    return {
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1 (555) 123-4567',
      bio: 'Passionate volunteer dedicated to making a positive impact in the community.',
    };
  });
  const [calendarView, setCalendarView] = useState<'month' | 'week'>('month');
  const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());

  // Save to localStorage whenever values change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.log('Saving to localStorage:', { totalHours, eventsAttended, registeredEvents: Array.from(registeredEvents), checkedIn: Array.from(checkedIn) });
      localStorage.setItem('demo_totalHours', totalHours.toString());
      localStorage.setItem('demo_eventsAttended', eventsAttended.toString());
      localStorage.setItem('demo_registeredEvents', JSON.stringify(Array.from(registeredEvents)));
      localStorage.setItem('demo_checkedIn', JSON.stringify(Array.from(checkedIn)));
    }
  }, [totalHours, eventsAttended, registeredEvents, checkedIn]);

  const handleRegister = (eventId: string) => {
    console.log('handleRegister called for event:', eventId);
    if (!registeredEvents.has(eventId)) {
      const newRegistered = new Set(registeredEvents).add(eventId);
      setRegisteredEvents(newRegistered);
      setEventsAttended((prev) => prev + 1);
      console.log('Registered! New eventsAttended:', eventsAttended + 1);
    }
  };

  const handleCheckIn = (eventId: string) => {
    console.log('handleCheckIn called for event:', eventId);
    if (!checkedIn.has(eventId)) {
      const newCheckedIn = new Set(checkedIn).add(eventId);
      setCheckedIn(newCheckedIn);
      setTotalHours((prev) => prev + 4);
      console.log('Checked in! New totalHours:', totalHours + 4);
    }
  };

  const handleUnregister = (eventId: string) => {
    console.log('handleUnregister called for event:', eventId);
    if (registeredEvents.has(eventId)) {
      const newRegistered = new Set(registeredEvents);
      newRegistered.delete(eventId);
      setRegisteredEvents(newRegistered);
      setEventsAttended((prev) => Math.max(0, prev - 1));
      
      // Also remove check-in if they had checked in
      if (checkedIn.has(eventId)) {
        const newCheckedIn = new Set(checkedIn);
        newCheckedIn.delete(eventId);
        setCheckedIn(newCheckedIn);
        setTotalHours((prev) => Math.max(0, prev - 4));
        console.log('Unregistered and removed check-in!');
      } else {
        console.log('Unregistered!');
      }
    }
  };

  const resetDemo = () => {
    setRegisteredEvents(new Set());
    setEventsAttended(0);
    setTotalHours(0);
    setSelectedEvent(null);
    setCheckedIn(new Set());
    setUserProfile({
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1 (555) 123-4567',
      bio: 'Passionate volunteer dedicated to making a positive impact in the community.',
    });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('demo_totalHours');
      localStorage.removeItem('demo_eventsAttended');
      localStorage.removeItem('demo_registeredEvents');
      localStorage.removeItem('demo_checkedIn');
      localStorage.removeItem('demo_userProfile');
    }
  };

  const saveUserProfile = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('demo_userProfile', JSON.stringify(userProfile));
    }
  };

  // Calendar helpers
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return { firstDay, daysInMonth };
  };

  const { firstDay, daysInMonth } = getDaysInMonth(currentCalendarDate);
  const today = new Date().getDate();
  const isCurrentMonth =
    currentCalendarDate.getMonth() === new Date().getMonth() &&
    currentCalendarDate.getFullYear() === new Date().getFullYear();

  const hasEvent = (day: number) => {
    return DUMMY_EVENTS.some((event) => {
      const eventDate = new Date(event.date);
      return (
        eventDate.getDate() === day &&
        eventDate.getMonth() === currentCalendarDate.getMonth() &&
        eventDate.getFullYear() === currentCalendarDate.getFullYear()
      );
    });
  };

  const getEventsForDay = (day: number) => {
    return DUMMY_EVENTS.filter((event) => {
      const eventDate = new Date(event.date);
      return (
        eventDate.getDate() === day &&
        eventDate.getMonth() === currentCalendarDate.getMonth() &&
        eventDate.getFullYear() === currentCalendarDate.getFullYear()
      );
    });
  };

  const upcomingEvents = DUMMY_EVENTS.filter((event) => event.status === 'upcoming');
  const completedEvents = DUMMY_EVENTS.filter((event) => event.status === 'completed');

  const stats = [
    {
      title: 'Events Attended',
      value: eventsAttended,
      icon: CalendarIcon,
      trend: { value: 8, isPositive: true },
    },
    {
      title: 'Hours Volunteered',
      value: totalHours,
      icon: Clock,
      trend: { value: 12, isPositive: true },
    },
    {
      title: 'Impact Score',
      value: '92%',
      icon: Award,
      trend: { value: 5, isPositive: true },
    },
  ];

  const demoNavItems = [
    { label: 'Dashboard', icon: Home },
    { label: 'Calendar', icon: CalendarIcon },
    { label: 'Organizations', icon: Building2 },
    { label: 'Analytics', icon: Sparkles },
    { label: 'Settings', icon: Settings },
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', duration: 0.4 }}
          className="fixed inset-0 bg-gradient-to-br from-yellow-50 via-white to-yellow-50 flex flex-col"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex flex-1 min-h-0">
            <aside className="hidden lg:flex w-64 flex-col bg-white border-r border-hiveGray-light">
              <div className="p-5 border-b border-hiveGray-light flex items-center gap-3">
                <svg
                  className="w-8 h-8 text-hiveYellow fill-hiveYellow"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M12 2L20 7L20 17L12 22L4 17L4 7L12 2Z" />
                </svg>
                <span className="text-2xl font-bold text-hiveGray-dark">HIVE</span>
              </div>

              <div className="px-4 py-4 border-b border-hiveGray-light">
                <div className="p-3 rounded-xl bg-hiveYellow/10 border border-hiveYellow/20">
                  <div className="text-xs text-hiveGray mb-1">Organization</div>
                  <div className="font-semibold text-hiveGray-dark">Everett Key Club</div>
                  <div className="text-xs text-hiveGray mt-1">Demo Member</div>
                </div>
              </div>

              <nav className="px-3 py-4 space-y-2">
                {demoNavItems.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => setActiveTab(item.label.toLowerCase() as any)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === item.label.toLowerCase()
                        ? 'bg-hiveYellow text-hiveGray-dark'
                        : 'text-hiveGray hover:bg-hiveGray-light'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    {item.label}
                  </button>
                ))}
              </nav>

              <div className="mt-auto p-4 border-t border-hiveGray-light space-y-2">
                <HiveButton variant="outline" className="w-full" onClick={resetDemo}>
                  Reset Demo
                </HiveButton>
                <HiveButton variant="outline" className="w-full" onClick={onClose}>
                  Logout
                </HiveButton>
              </div>
            </aside>

            <div className="flex-1 min-w-0 bg-hiveGray-light">
              <div className="sticky top-0 z-10 bg-hiveWhite/90 backdrop-blur-md border-b border-hiveGray-light">
                <div className="flex items-center justify-between h-16 px-6">
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-bold text-hiveGray-dark capitalize">{activeTab}</span>
                    <span className="text-sm text-hiveGray">(Demo)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-sm text-hiveGray">{userProfile.name}</div>
                    <motion.button
                      onClick={onClose}
                      whileHover={{ scale: 1.1, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      className="w-9 h-9 rounded-full bg-hiveGray-light hover:bg-hiveGray-light/80 flex items-center justify-center text-hiveGray-dark transition-colors"
                      aria-label="Close demo"
                    >
                      <X className="w-5 h-5" />
                    </motion.button>
                  </div>
                </div>
              </div>

              <div className="p-6 overflow-y-auto h-[calc(100vh-64px)]">
                {/* Dashboard View */}
                {activeTab === 'dashboard' && (
                  <>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                      {stats.map((stat, index) => (
                        <StatCard key={stat.title} {...stat} delay={index * 0.1} />
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <HiveCard hoverable={false}>
                      <h3 className="text-2xl font-bold text-hiveGray-dark mb-4 flex items-center gap-2">
                        <CalendarIcon className="w-6 h-6 text-hiveYellow" />
                        Upcoming Events
                      </h3>
                      <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                        {upcomingEvents.map((event, index) => (
                          <motion.div
                            key={event.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 + index * 0.1 }}
                            whileHover={{ x: 4 }}
                            className={`p-4 rounded-lg border cursor-pointer transition-all ${
                              selectedEvent?.id === event.id
                                ? 'border-hiveYellow bg-hiveYellow/5 shadow-md'
                                : 'border-hiveGray-light hover:border-hiveYellow hover:bg-hiveYellow/5'
                            }`}
                            onClick={() => setSelectedEvent(event)}
                          >
                            <h4 className="font-semibold text-hiveGray-dark mb-2">{event.title}</h4>
                            <div className="space-y-1 text-sm text-hiveGray mb-3">
                              <p className="flex items-center gap-2">
                                <CalendarIcon className="w-4 h-4" />
                                {new Date(event.date).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </p>
                              <p className="flex items-center gap-2">
                                <Clock className="w-4 h-4" />
                                {event.time}
                              </p>
                              <p className="flex items-center gap-2">
                                <MapPin className="w-4 h-4" />
                                {event.location}
                              </p>
                            </div>
                            <div className="flex flex-col gap-2 mt-3">
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-hiveGray">
                                  {event.attendees + (registeredEvents.has(event.id) ? 1 : 0)} / {event.maxAttendees} registered
                                </span>
                                {registeredEvents.has(event.id) && (
                                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                                    ✓ Registered
                                  </span>
                                )}
                              </div>
                              <div className="flex gap-2">
                                {!registeredEvents.has(event.id) ? (
                                  <HiveButton
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRegister(event.id);
                                    }}
                                    disabled={event.attendees >= event.maxAttendees}
                                    className="flex-1"
                                  >
                                    {event.attendees >= event.maxAttendees ? 'Full' : 'Register'}
                                  </HiveButton>
                                ) : (
                                  <>
                                    <HiveButton
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleCheckIn(event.id);
                                      }}
                                      disabled={checkedIn.has(event.id)}
                                      className="flex-1"
                                    >
                                      {checkedIn.has(event.id) ? '✓ Checked In' : 'Check In'}
                                    </HiveButton>
                                    <HiveButton
                                      size="sm"
                                      variant="outline"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleUnregister(event.id);
                                      }}
                                      className="flex-1"
                                    >
                                      Cancel
                                    </HiveButton>
                                  </>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </HiveCard>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <HiveCard hoverable={false}>
                      <AnimatePresence mode="wait">
                        {selectedEvent ? (
                          <motion.div
                            key="details"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                          >
                            <h3 className="text-2xl font-bold text-hiveGray-dark mb-4">Event Details</h3>

                            <div className="space-y-4">
                              <div>
                                <h4 className="text-xl font-bold text-hiveGray-dark mb-2">
                                  {selectedEvent.title}
                                </h4>
                                <p className="text-hiveGray">{selectedEvent.description}</p>
                              </div>

                              <div className="space-y-3 py-4 border-t border-b border-hiveGray-light">
                                <div className="flex items-center gap-3 text-hiveGray">
                                  <CalendarIcon className="w-5 h-5 text-hiveYellow" />
                                  <span>
                                    {new Date(selectedEvent.date).toLocaleDateString('en-US', {
                                      weekday: 'long',
                                      month: 'long',
                                      day: 'numeric',
                                      year: 'numeric',
                                    })}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 text-hiveGray">
                                  <Clock className="w-5 h-5 text-hiveYellow" />
                                  <span>{selectedEvent.time}</span>
                                </div>
                                <div className="flex items-center gap-3 text-hiveGray">
                                  <MapPin className="w-5 h-5 text-hiveYellow" />
                                  <span>{selectedEvent.location}</span>
                                </div>
                                <div className="flex items-center gap-3 text-hiveGray">
                                  <Users className="w-5 h-5 text-hiveYellow" />
                                  <span>
                                    {selectedEvent.attendees} / {selectedEvent.maxAttendees} registered
                                  </span>
                                </div>
                              </div>

                              {selectedEvent.status === 'upcoming' && (
                                <HiveButton
                                  onClick={() => handleRegister(selectedEvent.id)}
                                  disabled={
                                    selectedEvent.attendees >= selectedEvent.maxAttendees ||
                                    registeredEvents.has(selectedEvent.id)
                                  }
                                  className="w-full"
                                >
                                  {registeredEvents.has(selectedEvent.id) ? (
                                    <>
                                      <CheckCircle2 className="w-5 h-5 mr-2" />
                                      Successfully Registered
                                    </>
                                  ) : selectedEvent.attendees >= selectedEvent.maxAttendees ? (
                                    'Event Full'
                                  ) : (
                                    'Register for Event'
                                  )}
                                </HiveButton>
                              )}

                              {selectedEvent.status === 'completed' && (
                                <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-xl">
                                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                                  <span className="text-green-700 font-semibold">Event Completed</span>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="completed"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                          >
                            <h3 className="text-2xl font-bold text-hiveGray-dark mb-4 flex items-center gap-2">
                              <CheckCircle2 className="w-6 h-6 text-green-600" />
                              Completed Events
                            </h3>
                            <div className="space-y-3">
                              {completedEvents.map((event, index) => (
                                <motion.div
                                  key={event.id}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: 0.5 + index * 0.1 }}
                                  className="p-4 rounded-xl bg-green-50 border border-green-200"
                                >
                                  <h4 className="font-bold text-hiveGray-dark mb-2">{event.title}</h4>
                                  <div className="space-y-1 text-sm text-hiveGray">
                                    <p className="flex items-center gap-2">
                                      <CalendarIcon className="w-4 h-4" />
                                      {new Date(event.date).toLocaleDateString()}
                                    </p>
                                    <p className="flex items-center gap-2">
                                      <Users className="w-4 h-4" />
                                      {event.attendees} volunteers
                                    </p>
                                  </div>
                                </motion.div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </HiveCard>
                  </motion.div>
                </div>
                  </>
                )}

                {/* Calendar View */}
                {activeTab === 'calendar' && (
                  <div className="max-w-6xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-3xl font-bold text-hiveGray-dark">
                        {monthNames[currentCalendarDate.getMonth()]} {currentCalendarDate.getFullYear()}
                      </h2>
                      <div className="flex gap-2">
                        <HiveButton
                          variant={calendarView === 'month' ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => setCalendarView('month')}
                        >
                          Month
                        </HiveButton>
                        <HiveButton
                          variant={calendarView === 'week' ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => setCalendarView('week')}
                        >
                          Week
                        </HiveButton>
                      </div>
                    </div>

                    <HiveCard>
                      <div className="flex justify-between items-center mb-6">
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() =>
                            setCurrentCalendarDate(
                              new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth() - 1, 1)
                            )
                          }
                          className="p-2 rounded-lg hover:bg-hiveGray-light transition-colors"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </motion.button>
                        <h3 className="text-xl font-semibold">
                          {monthNames[currentCalendarDate.getMonth()]} {currentCalendarDate.getFullYear()}
                        </h3>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() =>
                            setCurrentCalendarDate(
                              new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth() + 1, 1)
                            )
                          }
                          className="p-2 rounded-lg hover:bg-hiveGray-light transition-colors"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </motion.button>
                      </div>

                      <div className="grid grid-cols-7 gap-2 mb-4">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                          <div key={day} className="text-center text-sm font-semibold text-hiveGray py-2">
                            {day}
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-2">
                        {Array.from({ length: firstDay }).map((_, i) => (
                          <div key={`empty-${i}`} className="aspect-square" />
                        ))}
                        {Array.from({ length: daysInMonth }).map((_, i) => {
                          const day = i + 1;
                          const dayHasEvent = hasEvent(day);
                          const isToday = isCurrentMonth && day === today;

                          return (
                            <motion.div
                              key={day}
                              whileHover={{ scale: 1.05 }}
                              className={`aspect-square p-2 rounded-lg border cursor-pointer transition-all ${
                                isToday
                                  ? 'border-hiveYellow bg-hiveYellow/10 font-bold'
                                  : dayHasEvent
                                  ? 'border-hiveYellow/50 bg-hiveYellow/5'
                                  : 'border-hiveGray-light hover:border-hiveYellow hover:bg-hiveYellow/5'
                              }`}
                            >
                              <div className="flex flex-col h-full">
                                <span className="text-sm">{day}</span>
                                {dayHasEvent && (
                                  <div className="mt-auto">
                                    <div className="w-2 h-2 bg-hiveYellow rounded-full" />
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </HiveCard>

                    <div className="mt-6">
                      <h3 className="text-xl font-bold text-hiveGray-dark mb-4">Upcoming Events</h3>
                      <div className="grid gap-4">
                        {upcomingEvents.map((event) => (
                          <HiveCard key={event.id} hoverable>
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-bold text-hiveGray-dark mb-2">{event.title}</h4>
                                <div className="space-y-1 text-sm text-hiveGray">
                                  <p className="flex items-center gap-2">
                                    <CalendarIcon className="w-4 h-4" />
                                    {new Date(event.date).toLocaleDateString()}
                                  </p>
                                  <p className="flex items-center gap-2">
                                    <Clock className="w-4 h-4" />
                                    {event.time}
                                  </p>
                                  <p className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4" />
                                    {event.location}
                                  </p>
                                </div>
                              </div>
                              {registeredEvents.has(event.id) && (
                                <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium">
                                  Registered
                                </span>
                              )}
                            </div>
                          </HiveCard>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Organizations View */}
                {activeTab === 'organizations' && (
                  <div className="max-w-5xl mx-auto">
                    <div className="flex justify-between items-center mb-8">
                      <div>
                        <h2 className="text-3xl font-bold text-hiveGray-dark mb-2">Your Organizations</h2>
                        <p className="text-hiveGray">Join an organization to get started</p>
                      </div>
                      <HiveButton>
                        <Plus className="w-5 h-5 mr-2" />
                        Join Organization
                      </HiveButton>
                    </div>

                    <HiveCard>
                      <div className="text-center py-12">
                        <div className="w-16 h-16 bg-hiveYellow/10 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Building2 className="w-8 h-8 text-hiveYellow" />
                        </div>
                        <h3 className="text-2xl font-bold text-hiveGray-dark mb-2">No Organizations Yet</h3>
                        <p className="text-hiveGray mb-6">
                          Join an organization with a code or create your own to get started with volunteer events
                        </p>
                        <div className="flex gap-4 justify-center">
                          <HiveButton>
                            <Key className="w-5 h-5 mr-2" />
                            Join with Code
                          </HiveButton>
                          <HiveButton variant="outline">
                            <Plus className="w-5 h-5 mr-2" />
                            Create Organization
                          </HiveButton>
                        </div>
                      </div>
                    </HiveCard>

                    <div className="grid md:grid-cols-2 gap-6 mt-8">
                      <HiveCard>
                        <div className="flex items-start gap-3 mb-4">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Users className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-bold text-hiveGray-dark">After Joining</h4>
                          </div>
                        </div>
                        <ul className="space-y-2 text-sm text-hiveGray">
                          <li className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                            Access organization events
                          </li>
                          <li className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                            View events on your dashboard
                          </li>
                          <li className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                            See events in your calendar
                          </li>
                          <li className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                            Connect with other members
                          </li>
                        </ul>
                      </HiveCard>

                      <HiveCard>
                        <div className="flex items-start gap-3 mb-4">
                          <div className="w-10 h-10 bg-hiveYellow/20 rounded-lg flex items-center justify-center">
                            <Plus className="w-5 h-5 text-hiveYellow" />
                          </div>
                          <div>
                            <h4 className="font-bold text-hiveGray-dark">Create Organization</h4>
                          </div>
                        </div>
                        <p className="text-sm text-hiveGray mb-4">
                          Want to start your own organization? Create one and get your unique join code to share with
                          members.
                        </p>
                        <HiveButton variant="outline" className="w-full">
                          Create New Organization
                        </HiveButton>
                      </HiveCard>
                    </div>
                  </div>
                )}

                {/* Settings View */}
                {activeTab === 'settings' && (
                  <div className="max-w-4xl mx-auto space-y-6">
                    <div className="mb-8">
                      <h2 className="text-3xl font-bold text-hiveGray-dark mb-2">Settings</h2>
                      <p className="text-hiveGray">Manage your account settings and preferences</p>
                    </div>

                    <HiveCard>
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-hiveYellow/20 rounded-lg flex items-center justify-center">
                          <User className="w-5 h-5 text-hiveYellow" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-hiveGray-dark">Profile Information</h3>
                          <p className="text-sm text-hiveGray">Update your personal details</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-hiveGray-dark mb-2">Full Name</label>
                          <HiveInput
                            value={userProfile.name}
                            onChange={(e) => setUserProfile({ ...userProfile, name: e.target.value })}
                            placeholder="Enter your name"
                          />
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-hiveGray-dark mb-2">Email Address</label>
                            <HiveInput
                              type="email"
                              value={userProfile.email}
                              onChange={(e) => setUserProfile({ ...userProfile, email: e.target.value })}
                              placeholder="your.email@example.com"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-hiveGray-dark mb-2">Phone Number</label>
                            <HiveInput
                              type="tel"
                              value={userProfile.phone}
                              onChange={(e) => setUserProfile({ ...userProfile, phone: e.target.value })}
                              placeholder="+1 (555) 123-4567"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-hiveGray-dark mb-2">Bio</label>
                          <textarea
                            value={userProfile.bio}
                            onChange={(e) => setUserProfile({ ...userProfile, bio: e.target.value })}
                            className="w-full px-4 py-3 border border-hiveGray-light rounded-xl focus:outline-none focus:ring-2 focus:ring-hiveYellow focus:border-transparent resize-none"
                            rows={4}
                            placeholder="Tell us about yourself..."
                          />
                        </div>

                        <div className="flex justify-end">
                          <HiveButton onClick={saveUserProfile}>
                            <Save className="w-5 h-5 mr-2" />
                            Save Profile
                          </HiveButton>
                        </div>
                      </div>
                    </HiveCard>

                    <HiveCard>
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Bell className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-hiveGray-dark">Notifications</h3>
                          <p className="text-sm text-hiveGray">Manage how you receive updates</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-hiveGray-light/50 rounded-xl">
                          <div>
                            <p className="font-medium text-hiveGray-dark">Email Notifications</p>
                            <p className="text-sm text-hiveGray">Receive updates via email</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" className="sr-only peer" defaultChecked />
                            <div className="w-11 h-6 bg-hiveGray-light rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-hiveYellow"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-hiveGray-light/50 rounded-xl">
                          <div>
                            <p className="font-medium text-hiveGray-dark">Event Reminders</p>
                            <p className="text-sm text-hiveGray">Get reminded before events</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" className="sr-only peer" defaultChecked />
                            <div className="w-11 h-6 bg-hiveGray-light rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-hiveYellow"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-hiveGray-light/50 rounded-xl">
                          <div>
                            <p className="font-medium text-hiveGray-dark">Weekly Digest</p>
                            <p className="text-sm text-hiveGray">Summary of your activity</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" className="sr-only peer" />
                            <div className="w-11 h-6 bg-hiveGray-light rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-hiveYellow"></div>
                          </label>
                        </div>
                      </div>
                    </HiveCard>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
