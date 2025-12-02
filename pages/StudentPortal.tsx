
import React, { useState, useEffect, useMemo } from 'react';
import { getClasses, getSessions, getStudents, saveStudent } from '../services/store';
import { ClassGroup, Session, Student } from '../types';
import { Video, FileText, Calendar, ExternalLink, ArrowLeft, Folder, BookOpen, Loader2, Calculator, GraduationCap, Filter, X, Users, User, Edit, Save, CheckCircle } from 'lucide-react';

const StudentPortal: React.FC = () => {
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  
  // New state for tabs and students
  const [activeTab, setActiveTab] = useState<'sessions' | 'grades' | 'students'>('sessions');
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);

  // Student Profile / Edit State
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Date Filter State
  const [filterDate, setFilterDate] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const [fetchedClasses, fetchedSessions] = await Promise.all([
        getClasses(),
        getSessions()
      ]);
      setClasses(fetchedClasses);
      setSessions(fetchedSessions);
      setIsLoading(false);
    };
    fetchData();
  }, []);

  // Fetch students when a class is selected
  useEffect(() => {
    if (selectedClassId) {
        const fetchStudentsData = async () => {
            setIsLoadingStudents(true);
            const data = await getStudents(selectedClassId);
            setStudents(data);
            setIsLoadingStudents(false);
        };
        fetchStudentsData();
    } else {
        setStudents([]);
    }
  }, [selectedClassId]);

  const handleClassSelect = (classId: string) => {
      setSelectedClassId(classId);
      setActiveTab('sessions'); // Reset to sessions tab when entering a class
      setFilterDate(''); // Reset filter when changing class
  };

  const handleBackToClasses = () => {
      setSelectedClassId(null);
      setStudents([]);
      setFilterDate('');
      setViewingStudent(null);
  };

  const filteredSessions = selectedClassId
    ? sessions.filter(s => {
        const matchesClass = s.classId === selectedClassId;
        // Filter by Month: Check if session date (YYYY-MM-DD) starts with filterDate (YYYY-MM)
        const matchesDate = filterDate ? s.date.startsWith(filterDate) : true;
        return matchesClass && matchesDate;
    })
    : [];
  
  // Compute available months from the sessions of the selected class
  const availableMonths = useMemo(() => {
    if (!selectedClassId) return [];
    const classSessions = sessions.filter(s => s.classId === selectedClassId);
    // Extract YYYY-MM
    const months = new Set(classSessions.map(s => s.date.substring(0, 7)));
    return Array.from(months).sort().reverse(); // Sort newest first
  }, [sessions, selectedClassId]);

  const formatMonth = (monthStr: string) => {
    if (!monthStr) return '';
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('default', { month: 'long', year: 'numeric' });
  };

  const currentClass = classes.find(c => c.id === selectedClassId);

  // Convert Dropbox share links to direct stream links
  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    try {
        // Handle common Dropbox URL formats
        if (url.includes('dropbox.com')) {
            // Replace www.dropbox.com with dl.dropboxusercontent.com for direct streaming
            return url.replace('www.dropbox.com', 'dl.dropboxusercontent.com').replace('?dl=0', '');
        }
        return url;
    } catch (e) {
        return url;
    }
  };

  const calculateAverage = (s: Student) => {
    const sum = (Number(s.note1) || 0) + (Number(s.note2) || 0) + (Number(s.note3) || 0);
    return (sum / 3).toFixed(2);
  };

  // Student Profile Handlers
  const handleOpenStudentProfile = (student: Student) => {
      setViewingStudent(student);
      setEditName(student.name);
      setIsEditingProfile(false);
  };

  const handleSaveProfile = async () => {
      if (!viewingStudent || !editName.trim()) return;
      setIsSavingProfile(true);

      const updatedStudent = { ...viewingStudent, name: editName };
      const saved = await saveStudent(updatedStudent);

      if (saved) {
          // Update local list
          setStudents(prev => prev.map(s => s.id === saved.id ? saved : s));
          setViewingStudent(saved);
          setIsEditingProfile(false);
      } else {
          alert("Failed to update profile.");
      }
      setIsSavingProfile(false);
  };

  if (isLoading) {
      return (
          <div className="min-h-screen bg-slate-50 flex items-center justify-center">
              <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto mb-2" />
                  <p className="text-slate-500">Loading Content...</p>
              </div>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-brand-600 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-white">Student Portal</h1>
            <p className="mt-2 text-brand-100">
                {selectedClassId ? `Resources & Grades for ${currentClass?.name}` : 'Select your class to view sessions and resources.'}
            </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Class Selection Grid */}
        {!selectedClassId && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {classes.map(cls => {
                    const sessionCount = sessions.filter(s => s.classId === cls.id).length;
                    return (
                        <div 
                            key={cls.id} 
                            onClick={() => handleClassSelect(cls.id)}
                            className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 cursor-pointer hover:border-brand-500 hover:shadow-md transition-all group"
                        >
                            <div className="flex items-start gap-4">
                                <div className="p-3 bg-brand-50 rounded-lg group-hover:bg-brand-100 transition-colors">
                                    <BookOpen className="w-8 h-8 text-brand-600" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900">{cls.name}</h3>
                                    <p className="text-sm text-slate-500 mt-1">{cls.description}</p>
                                    <span className="inline-flex items-center mt-3 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                                        {sessionCount} {sessionCount === 1 ? 'Session' : 'Sessions'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
                {classes.length === 0 && (
                    <div className="col-span-full text-center py-12 text-slate-500">
                        No classes available at the moment.
                    </div>
                )}
            </div>
        )}

        {/* Class Detail View */}
        {selectedClassId && (
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                     <button 
                        onClick={handleBackToClasses}
                        className="flex items-center text-sm font-medium text-slate-600 hover:text-brand-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Back to All Classes
                    </button>

                    <div className="flex space-x-2 bg-slate-100 p-1 rounded-lg overflow-x-auto">
                        <button
                            onClick={() => setActiveTab('sessions')}
                            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${
                                activeTab === 'sessions' 
                                ? 'bg-white text-brand-600 shadow-sm' 
                                : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            <Video className="w-4 h-4 mr-2" />
                            Sessions
                        </button>
                        <button
                            onClick={() => setActiveTab('grades')}
                            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${
                                activeTab === 'grades' 
                                ? 'bg-white text-brand-600 shadow-sm' 
                                : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            <GraduationCap className="w-4 h-4 mr-2" />
                            Grades
                        </button>
                         <button
                            onClick={() => setActiveTab('students')}
                            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${
                                activeTab === 'students' 
                                ? 'bg-white text-brand-600 shadow-sm' 
                                : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            <Users className="w-4 h-4 mr-2" />
                            Class Roster
                        </button>
                    </div>
                </div>

                {/* Sessions Tab Content */}
                {activeTab === 'sessions' && (
                    <div className="space-y-6 animate-fadeIn">
                        
                        {/* Dynamic Month Filters */}
                        {availableMonths.length > 0 && (
                            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">
                                <h3 className="text-sm font-medium text-slate-700 mb-3 flex items-center">
                                    <Calendar className="w-4 h-4 mr-2 text-brand-600" />
                                    Filter by Month
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        onClick={() => setFilterDate('')}
                                        className={`px-4 py-2 rounded-full text-xs font-medium border transition-all ${
                                            filterDate === ''
                                                ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                                                : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        All Months
                                    </button>
                                    {availableMonths.map(month => (
                                        <button
                                            key={month}
                                            onClick={() => setFilterDate(filterDate === month ? '' : month)}
                                            className={`px-4 py-2 rounded-full text-xs font-medium border transition-all flex items-center gap-2 ${
                                                filterDate === month
                                                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                                                    : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            {filterDate === month && <CheckCircle className="w-3 h-3" />}
                                            {formatMonth(month)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {filteredSessions.map(session => {
                                const videoUrls = session.videoUrls && session.videoUrls.length > 0 ? session.videoUrls : [session.videoUrl];

                                return (
                                <div key={session.id} className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                                    <div className="p-6">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <h3 className="text-xl font-bold text-slate-900">{session.title}</h3>
                                                <p className="text-sm text-slate-500 mt-1">{session.description}</p>
                                            </div>
                                            <div className="flex items-center text-slate-400 text-sm">
                                                <Calendar className="w-4 h-4 mr-1" />
                                                {session.date}
                                            </div>
                                        </div>
                                        
                                        {/* Video Players (Stack) */}
                                        <div className="mb-6 space-y-4">
                                            {videoUrls.map((url, idx) => (
                                                <div key={idx} className="rounded-lg overflow-hidden bg-black aspect-video shadow-sm">
                                                    <video 
                                                        controls 
                                                        className="w-full h-full"
                                                        src={getEmbedUrl(url)}
                                                    >
                                                        Your browser does not support the video tag.
                                                    </video>
                                                </div>
                                            ))}
                                        </div>

                                        {session.aiNotes && (
                                            <div className="mb-6 bg-amber-50 p-4 rounded-lg border border-amber-200 text-sm">
                                                <h4 className="font-semibold text-amber-900 mb-2">Exam Preparation Notes</h4>
                                                <p className="text-amber-800 whitespace-pre-line">{session.aiNotes}</p>
                                            </div>
                                        )}

                                        <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
                                            {session.pdfUrl && (
                                                <a 
                                                    href={session.pdfUrl} 
                                                    target="_blank" 
                                                    rel="noreferrer"
                                                    className="inline-flex items-center px-4 py-2 bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors"
                                                >
                                                    <FileText className="w-4 h-4 mr-2" />
                                                    Download PDF
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                );
                        })}
                        {filteredSessions.length === 0 && (
                            <div className="text-center py-20 bg-white rounded-lg border border-slate-200 border-dashed">
                                <p className="text-slate-500">
                                    {filterDate ? 'No sessions found for this month.' : 'No sessions found for this class.'}
                                </p>
                                {filterDate && (
                                    <button 
                                        onClick={() => setFilterDate('')}
                                        className="mt-2 text-brand-600 hover:underline text-sm"
                                    >
                                        Show All Sessions
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Grades Tab Content */}
                {activeTab === 'grades' && (
                    <div className="bg-white shadow-sm rounded-lg border border-slate-200 overflow-hidden animate-fadeIn">
                        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center">
                                <Calculator className="w-5 h-5 mr-2 text-brand-600" />
                                Class Gradebook
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">
                                View scores and performance averages for all students in this class.
                            </p>
                        </div>
                        
                        {isLoadingStudents ? (
                             <div className="text-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto" />
                                <p className="mt-2 text-slate-500">Loading grades...</p>
                             </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Student Name</th>
                                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Note 1</th>
                                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Note 2</th>
                                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Note 3</th>
                                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Average</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-slate-200">
                                        {students.map((student) => (
                                            <tr key={student.id} className="hover:bg-slate-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                                                    {student.name}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 text-center">
                                                    {student.note1}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 text-center">
                                                    {student.note2}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 text-center">
                                                    {student.note3}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-brand-600 text-center">
                                                    {calculateAverage(student)}
                                                </td>
                                            </tr>
                                        ))}
                                        {students.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-12 text-center text-slate-500 text-sm">
                                                    No grades available for this class yet.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                 {/* Student Roster / Profiles Tab Content */}
                 {activeTab === 'students' && (
                    <div className="space-y-6 animate-fadeIn">
                         <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 mb-6">
                             <h2 className="text-lg font-bold text-slate-900 flex items-center">
                                <Users className="w-5 h-5 mr-2 text-brand-600" />
                                Class Roster
                             </h2>
                             <p className="text-sm text-slate-500">
                                 Select a student to view their detailed profile, notes, and progress.
                             </p>
                         </div>

                         {isLoadingStudents ? (
                             <div className="text-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto" />
                             </div>
                         ) : (
                             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                 {students.map(student => (
                                     <div 
                                        key={student.id} 
                                        onClick={() => handleOpenStudentProfile(student)}
                                        className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 flex flex-col items-center cursor-pointer hover:border-brand-500 hover:shadow-md transition-all group"
                                     >
                                         <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-brand-100 transition-colors">
                                             <User className="w-8 h-8 text-brand-600" />
                                         </div>
                                         <h3 className="text-lg font-bold text-slate-900 text-center mb-1">{student.name}</h3>
                                         <div className="flex items-center gap-2 mt-2">
                                              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">AVG</span>
                                              <span className="bg-slate-100 text-slate-800 text-xs font-bold px-2 py-1 rounded">
                                                  {calculateAverage(student)}
                                              </span>
                                         </div>
                                         <button className="mt-4 w-full py-2 text-xs font-medium text-brand-600 bg-brand-50 rounded hover:bg-brand-100 transition-colors">
                                             View Profile
                                         </button>
                                     </div>
                                 ))}
                                 {students.length === 0 && (
                                     <div className="col-span-full text-center py-12 text-slate-500 border border-dashed rounded-lg">
                                         No students found in this roster.
                                     </div>
                                 )}
                             </div>
                         )}
                    </div>
                )}
            </div>
        )}

        {/* Student Profile Modal */}
        {viewingStudent && (
             <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                 <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                     <div className="fixed inset-0 bg-slate-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setViewingStudent(null)}></div>
                     <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                     <div className="inline-block align-middle bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:max-w-md sm:w-full relative">
                         
                         {/* Header */}
                         <div className="bg-brand-600 px-4 py-5 sm:px-6 relative">
                             <button 
                                onClick={() => setViewingStudent(null)}
                                className="absolute top-4 right-4 text-brand-200 hover:text-white"
                             >
                                 <X className="w-6 h-6" />
                             </button>
                             <div className="flex items-center">
                                 <div className="bg-white/20 p-3 rounded-full backdrop-blur-sm mr-4">
                                     <User className="w-8 h-8 text-white" />
                                 </div>
                                 <div className="flex-1">
                                     <h3 className="text-xl font-bold text-white">Student Profile</h3>
                                     <p className="text-brand-100 text-sm">{currentClass?.name}</p>
                                 </div>
                             </div>
                         </div>

                         {/* Content */}
                         <div className="px-6 py-6 space-y-6">
                             {/* Name Section (Editable) */}
                             <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                 <div className="flex-1">
                                     <label className="block text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Full Name</label>
                                     {isEditingProfile ? (
                                         <div className="flex gap-2">
                                             <input 
                                                 type="text" 
                                                 className="block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-1 border"
                                                 value={editName}
                                                 onChange={(e) => setEditName(e.target.value)}
                                             />
                                             <button 
                                                 onClick={handleSaveProfile}
                                                 disabled={isSavingProfile}
                                                 className="p-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                                             >
                                                 {isSavingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                             </button>
                                         </div>
                                     ) : (
                                         <div className="text-lg font-bold text-slate-900">{viewingStudent.name}</div>
                                     )}
                                 </div>
                                 {!isEditingProfile && (
                                     <button 
                                         onClick={() => setIsEditingProfile(true)}
                                         className="ml-4 text-slate-400 hover:text-brand-600 flex flex-col items-center gap-1"
                                         title="Edit Name"
                                     >
                                         <Edit className="w-5 h-5" />
                                         <span className="text-[10px] uppercase font-bold">Edit</span>
                                     </button>
                                 )}
                             </div>

                             {/* Stats Overview */}
                             <div className="bg-slate-50 rounded-lg p-4 flex items-center justify-between">
                                 <div>
                                     <div className="text-sm text-slate-500">Overall Average</div>
                                     <div className="text-3xl font-bold text-brand-600">{calculateAverage(viewingStudent)}<span className="text-base text-slate-400 font-normal">/20</span></div>
                                 </div>
                                 <Calculator className="w-10 h-10 text-brand-200" />
                             </div>

                             {/* Detailed Grades */}
                             <div>
                                 <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center">
                                     <FileText className="w-4 h-4 mr-2 text-slate-500" />
                                     Assessment Scores
                                 </h4>
                                 <div className="space-y-3">
                                     <div>
                                         <div className="flex justify-between text-sm mb-1">
                                             <span className="text-slate-600">Note 1</span>
                                             <span className="font-semibold text-slate-900">{viewingStudent.note1}</span>
                                         </div>
                                         <div className="w-full bg-slate-200 rounded-full h-2">
                                             <div className="bg-brand-500 h-2 rounded-full" style={{ width: `${Math.min((viewingStudent.note1 / 20) * 100, 100)}%` }}></div>
                                         </div>
                                     </div>
                                     <div>
                                         <div className="flex justify-between text-sm mb-1">
                                             <span className="text-slate-600">Note 2</span>
                                             <span className="font-semibold text-slate-900">{viewingStudent.note2}</span>
                                         </div>
                                         <div className="w-full bg-slate-200 rounded-full h-2">
                                             <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${Math.min((viewingStudent.note2 / 20) * 100, 100)}%` }}></div>
                                         </div>
                                     </div>
                                     <div>
                                         <div className="flex justify-between text-sm mb-1">
                                             <span className="text-slate-600">Note 3</span>
                                             <span className="font-semibold text-slate-900">{viewingStudent.note3}</span>
                                         </div>
                                         <div className="w-full bg-slate-200 rounded-full h-2">
                                             <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${Math.min((viewingStudent.note3 / 20) * 100, 100)}%` }}></div>
                                         </div>
                                     </div>
                                 </div>
                             </div>
                         </div>
                     </div>
                 </div>
             </div>
        )}
      </div>
    </div>
  );
};

export default StudentPortal;
