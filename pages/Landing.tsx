
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Video, FileText, ClipboardList, Calendar, ArrowRight, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { getActivities, getSessions, getClasses } from '../services/store';
import { Activity, Session, ClassGroup } from '../types';

const Landing: React.FC = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [recentSessions, setRecentSessions] = useState<Session[]>([]);
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
        const [fetchedActivities, fetchedSessions, fetchedClasses] = await Promise.all([
            getActivities(),
            getSessions(),
            getClasses()
        ]);
        
        setActivities(fetchedActivities.slice(0, 3));
        setClasses(fetchedClasses);
        
        // Filter sessions that have video URLs AND are marked as featured
        const videos = fetchedSessions
            .filter(s => s.featured === true) // MUST be featured
            .filter(s => (s.videoUrl && s.videoUrl.length > 5) || (s.videoUrls && s.videoUrls.length > 0)) // MUST have a video
            .slice(0, 5); // Take top 5
            
        setRecentSessions(videos);
    };
    fetchData();
  }, []);

  // Helper to convert Dropbox links
  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    try {
        if (url.includes('dropbox.com')) {
            return url.replace('www.dropbox.com', 'dl.dropboxusercontent.com').replace('?dl=0', '');
        }
        return url;
    } catch (e) {
        return url;
    }
  };

  const nextVideo = () => {
    setCurrentVideoIndex((prev) => (prev + 1) % recentSessions.length);
  };

  const prevVideo = () => {
    setCurrentVideoIndex((prev) => (prev - 1 + recentSessions.length) % recentSessions.length);
  };

  const getClassName = (classId: string) => {
      return classes.find(c => c.id === classId)?.name || 'General';
  };

  const getCurrentVideoUrl = () => {
      const session = recentSessions[currentVideoIndex];
      if (!session) return '';
      if (session.videoUrls && session.videoUrls.length > 0) return session.videoUrls[0];
      return session.videoUrl;
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <div className="relative isolate overflow-hidden bg-gradient-to-b from-brand-100/20 to-white pt-14 pb-16 lg:pb-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold leading-6 text-brand-600 mb-6 uppercase tracking-wide">
              Platform created by Badr El Hamdaoui, Physical Education Teacher.
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
              Elevate Physical Education at <span className="text-brand-600">Les Emeraudes</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-600">
              The premier digital platform for PE teachers to share training sessions, videos, and study materials directly with students. Streamlined, accessible, and efficient.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Link
                to="/student"
                className="rounded-md bg-brand-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                Students Portal
              </Link>
              <Link to="/login" className="text-sm font-semibold leading-6 text-slate-900">
                Teacher Login <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Video Slider Section */}
      {recentSessions.length > 0 && (
        <div className="bg-slate-900 py-16">
            <div className="mx-auto max-w-7xl px-6 lg:px-8">
                <div className="mx-auto max-w-2xl text-center mb-10">
                    <h2 className="text-base font-semibold leading-7 text-brand-400">Featured Content</h2>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                        Latest Training Highlights
                    </p>
                </div>

                <div className="relative max-w-4xl mx-auto">
                    {/* Main Slider Content */}
                    <div className="bg-slate-800 rounded-2xl overflow-hidden shadow-2xl border border-slate-700">
                        <div className="aspect-video w-full bg-black relative group">
                            <video 
                                key={recentSessions[currentVideoIndex].id} // Force re-render on change
                                controls 
                                className="w-full h-full"
                                src={getEmbedUrl(getCurrentVideoUrl())}
                            >
                                Your browser does not support the video tag.
                            </video>
                        </div>
                        <div className="p-6 md:p-8">
                            <div className="flex items-center gap-2 text-brand-400 text-sm font-medium mb-2">
                                <Play className="w-4 h-4 fill-current" />
                                <span>{getClassName(recentSessions[currentVideoIndex].classId)}</span>
                                <span className="text-slate-600">•</span>
                                <span>{recentSessions[currentVideoIndex].date}</span>
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-2">
                                {recentSessions[currentVideoIndex].title}
                            </h3>
                            <p className="text-slate-300 line-clamp-2">
                                {recentSessions[currentVideoIndex].description}
                            </p>
                        </div>
                    </div>

                    {/* Navigation Buttons */}
                    {recentSessions.length > 1 && (
                        <>
                            <button 
                                onClick={prevVideo}
                                className="absolute top-1/2 -left-4 md:-left-12 -translate-y-1/2 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-sm transition-all"
                                aria-label="Previous video"
                            >
                                <ChevronLeft className="w-8 h-8" />
                            </button>
                            <button 
                                onClick={nextVideo}
                                className="absolute top-1/2 -right-4 md:-right-12 -translate-y-1/2 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-sm transition-all"
                                aria-label="Next video"
                            >
                                <ChevronRight className="w-8 h-8" />
                            </button>
                        </>
                    )}
                    
                    {/* Dots Indicator */}
                    <div className="flex justify-center gap-2 mt-6">
                        {recentSessions.map((_, idx) => (
                            <button
                                key={idx}
                                onClick={() => setCurrentVideoIndex(idx)}
                                className={`w-2 h-2 rounded-full transition-all ${
                                    idx === currentVideoIndex ? 'bg-brand-500 w-6' : 'bg-slate-600 hover:bg-slate-500'
                                }`}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Upcoming Activities Section */}
      {activities.length > 0 && (
          <div className="mx-auto max-w-7xl px-6 lg:px-8 py-12">
             <div className="mx-auto max-w-2xl text-center mb-10">
                <h2 className="text-base font-semibold leading-7 text-brand-600">Mark Your Calendar</h2>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                   Upcoming Events & Activities
                </p>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {activities.map(activity => (
                    <Link 
                        key={activity.id} 
                        to={`/activity/${activity.id}`}
                        className="group bg-white rounded-xl shadow-md overflow-hidden border border-slate-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col cursor-pointer"
                    >
                        {activity.imageUrl ? (
                             <div className="h-48 w-full overflow-hidden">
                                <img src={activity.imageUrl} alt={activity.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                             </div>
                        ) : (
                             <div className="h-48 w-full bg-slate-100 flex items-center justify-center group-hover:bg-slate-200 transition-colors">
                                <Calendar className="w-12 h-12 text-slate-300" />
                             </div>
                        )}
                        <div className="p-6 flex-1 flex flex-col">
                            <div className="flex items-center text-sm text-brand-600 font-semibold mb-2">
                                <Calendar className="w-4 h-4 mr-1.5" />
                                {activity.date}
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-brand-600 transition-colors">{activity.title}</h3>
                            <p className="text-slate-600 text-sm mb-4 line-clamp-3 flex-1">
                                {activity.description}
                            </p>
                            <div className="flex items-center text-sm font-medium text-brand-600 mt-auto">
                                View Full Details
                                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                            </div>
                        </div>
                    </Link>
                ))}
             </div>
          </div>
      )}

      {/* Features Grid */}
      <div className="mx-auto max-w-7xl px-6 lg:px-8 py-16 sm:py-24">
        <div className="mx-auto max-w-2xl lg:text-center">
          <h2 className="text-base font-semibold leading-7 text-brand-600">Better Learning</h2>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need to master your sport
          </p>
        </div>
        <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-4xl">
          <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-10 lg:max-w-none lg:grid-cols-2 lg:gap-y-16">
            <div className="relative pl-16">
              <dt className="text-base font-semibold leading-7 text-slate-900">
                <div className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600">
                  <Video className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                HD Video Sessions
              </dt>
              <dd className="mt-2 text-base leading-7 text-slate-600">
                Access high-quality training videos hosted securely via Dropbox. Watch techniques and drills anytime, anywhere.
              </dd>
            </div>
            <div className="relative pl-16">
              <dt className="text-base font-semibold leading-7 text-slate-900">
                <div className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600">
                  <FileText className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                Study Materials & PDFs
              </dt>
              <dd className="mt-2 text-base leading-7 text-slate-600">
                Download PDF guides, rule books, and session plans uploaded directly by your instructors.
              </dd>
            </div>
            <div className="relative pl-16">
              <dt className="text-base font-semibold leading-7 text-slate-900">
                <div className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600">
                  <ClipboardList className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                Exam Notes & Quizzes
              </dt>
              <dd className="mt-2 text-base leading-7 text-slate-600">
                Prepare for theoretical exams with detailed notes and AI-generated practice questions.
              </dd>
            </div>
            <div className="relative pl-16">
              <dt className="text-base font-semibold leading-7 text-slate-900">
                <div className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600">
                  <Calendar className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                Upcoming Events
              </dt>
              <dd className="mt-2 text-base leading-7 text-slate-600">
                Stay updated with the latest sports events, tournaments, and school activities.
              </dd>
            </div>
          </dl>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="bg-slate-50 border-t border-slate-200">
         <div className="mx-auto max-w-7xl overflow-hidden px-6 py-12 lg:px-8">
            <p className="text-center text-xs leading-5 text-slate-500">
               &copy; 2024 Ecole Les Emeraudes. All rights reserved.
            </p>
         </div>
      </footer>
    </div>
  );
};

export default Landing;
