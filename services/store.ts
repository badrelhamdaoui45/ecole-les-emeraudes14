import { supabase } from './supabase';
import { ClassGroup, Session, Student, Activity } from '../types';

// Map DB snake_case to TS camelCase
const mapClassFromDB = (data: any): ClassGroup => ({
  id: data.id,
  name: data.name,
  description: data.description || '',
});

const mapSessionFromDB = (data: any): Session => ({
  id: data.id,
  classId: data.class_id,
  title: data.title,
  description: data.description || '',
  videoUrl: data.video_url || '',
  pdfUrl: data.pdf_url,
  date: data.date,
  aiNotes: data.ai_notes,
  featured: data.featured || false,
});

const mapStudentFromDB = (data: any): Student => ({
  id: data.id,
  classId: data.class_id,
  name: data.name || '',
  note1: Number(data.note1) || 0,
  note2: Number(data.note2) || 0,
  note3: Number(data.note3) || 0,
});

const mapActivityFromDB = (data: any): Activity => ({
  id: data.id,
  title: data.title,
  date: data.date,
  description: data.description || '',
  imageUrl: data.image_url || '',
  pdfUrl: data.pdf_url || '',
});

// Helper to check for missing table errors
const isTableMissingError = (error: any) => {
  return error.code === '42P01' || error.code === 'PGRST205';
};

export const getClasses = async (): Promise<ClassGroup[]> => {
  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .order('created_at', { ascending: true });
  
  if (error) {
    if (isTableMissingError(error)) {
        console.warn('Supabase: "classes" table missing. Please run the SQL setup script.');
        return [];
    }
    console.error('Error fetching classes:', JSON.stringify(error, null, 2));
    return [];
  }
  return (data || []).map(mapClassFromDB);
};

export const saveClass = async (newClass: Partial<ClassGroup>): Promise<ClassGroup | null> => {
  const { data, error } = await supabase
    .from('classes')
    .insert([{ 
      name: newClass.name, 
      description: newClass.description 
    }])
    .select()
    .maybeSingle();

  if (error) {
    console.error('Error creating class:', JSON.stringify(error, null, 2));
    return null;
  }
  if (!data) return null;
  return mapClassFromDB(data);
};

export const deleteClass = async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('classes')
      .delete()
      .eq('id', id);
    
    if (error) {
        console.error('Error deleting class:', JSON.stringify(error, null, 2));
        return false;
    }
    return true;
};

export const getSessions = async (): Promise<Session[]> => {
  // 1. Fetch main session rows
  const { data: sessions, error } = await supabase
    .from('sessions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    if (isTableMissingError(error)) {
        console.warn('Supabase: "sessions" table missing. Please run the SQL setup script.');
        return [];
    }
    console.error('Error fetching sessions:', JSON.stringify(error, null, 2));
    return [];
  }

  // 2. Fetch extra videos from session_videos table
  const { data: extraVideos, error: videoError } = await supabase
    .from('session_videos')
    .select('*');

  if (videoError && !isTableMissingError(videoError)) {
      console.error('Error fetching extra videos:', JSON.stringify(videoError, null, 2));
  }

  // 3. Merge data
  return (sessions || []).map(s => {
      const session = mapSessionFromDB(s);
      
      // Get extra videos for this session
      const relatedVideos = extraVideos 
          ? extraVideos.filter((v: any) => v.session_id === s.id).map((v: any) => v.url)
          : [];

      // Combine: [primary_video_url, ...extra_videos]
      // Filter out empty strings
      const allUrls = [session.videoUrl, ...relatedVideos].filter(url => url && url.trim() !== '');
      
      // Deduplicate
      session.videoUrls = [...new Set(allUrls)];
      
      return session;
  });
};

export const uploadSessionVideo = async (file: File): Promise<string | null> => {
  try {
    // 1. Create a unique file name
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${fileName}`;

    // 2. Upload to 'videos' bucket
    const { error: uploadError } = await supabase.storage
      .from('videos')
      .upload(filePath, file);

    if (uploadError) {
      const msg = uploadError.message;
      // Check if bucket missing
      if (msg.includes("Bucket not found")) {
        alert("Supabase Error: 'videos' Storage Bucket not found.\n\nPlease create a public bucket named 'videos' in your Supabase Dashboard.");
      } else if (msg.includes("exceeded the maximum allowed size") || msg.includes("Payload Too Large")) {
        alert("Supabase Storage Error: File Too Large.\n\nThe video exceeds the size limit configured in your Supabase bucket.\n\nTO FIX:\n1. Go to Supabase Dashboard > Storage.\n2. Click on 'videos' bucket settings.\n3. Increase 'Upload File Size Limit' (e.g. to 500MB).");
      } else {
        console.error('Error uploading video:', uploadError);
        alert(`Upload failed: ${msg}`);
      }
      return null;
    }

    // 3. Get Public URL
    const { data } = supabase.storage
      .from('videos')
      .getPublicUrl(filePath);

    return data.publicUrl;
  } catch (error) {
    console.error("Unexpected upload error:", error);
    return null;
  }
};

export const saveSession = async (newSession: Partial<Session> & { videoUrls?: string[] }): Promise<Session | null> => {
  // Use the first video as the primary one for backward compatibility
  const primaryVideoUrl = newSession.videoUrls && newSession.videoUrls.length > 0 
      ? newSession.videoUrls[0] 
      : (newSession.videoUrl || '');

  // 1. Save Session Record
  const { data, error } = await supabase
    .from('sessions')
    .insert([{
      class_id: newSession.classId,
      title: newSession.title,
      description: newSession.description,
      video_url: primaryVideoUrl,
      pdf_url: newSession.pdfUrl,
      date: newSession.date,
      ai_notes: newSession.aiNotes,
      featured: newSession.featured || false
    }])
    .select()
    .maybeSingle();

  if (error) {
    console.error('Error saving session:', JSON.stringify(error, null, 2));
    return null;
  }
  if (!data) return null;
  
  const savedSession = mapSessionFromDB(data);

  // 2. Save Additional Videos (Index 1+) to session_videos table
  if (newSession.videoUrls && newSession.videoUrls.length > 1) {
      const extraVideos = newSession.videoUrls.slice(1).map(url => ({
          session_id: savedSession.id,
          url: url
      }));
      
      const { error: videoError } = await supabase
          .from('session_videos')
          .insert(extraVideos);

      if (videoError) {
           if (isTableMissingError(videoError)) {
               alert("Warning: 'session_videos' table missing. Only the first video was saved. Run SQL script to fix.");
           } else {
               console.error("Error saving extra videos:", videoError);
           }
      }
  }

  // Return complete object
  savedSession.videoUrls = newSession.videoUrls || (primaryVideoUrl ? [primaryVideoUrl] : []);
  
  return savedSession;
};

export const deleteSession = async (id: string): Promise<boolean> => {
  const { error } = await supabase
    .from('sessions')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting session:', JSON.stringify(error, null, 2));
    return false;
  }
  return true;
};

export const getStudents = async (classId: string): Promise<Student[]> => {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('class_id', classId)
    .order('name', { ascending: true });

  if (error) {
    if (isTableMissingError(error)) {
      console.warn('Supabase: "students" table missing. Please run the SQL setup script.');
      return [];
    }
    console.error('Error fetching students:', JSON.stringify(error, null, 2));
    return [];
  }
  return (data || []).map(mapStudentFromDB);
};

export const saveStudent = async (student: Partial<Student>): Promise<Student | null> => {
  const payload: any = {
    class_id: student.classId,
    name: student.name,
    note1: student.note1 ?? 0,
    note2: student.note2 ?? 0,
    note3: student.note3 ?? 0,
  };
  
  // Only include ID if it's a valid UUID (not a temp ID)
  if (student.id && !student.id.startsWith('temp-')) {
    payload.id = student.id;
  }

  const { data, error } = await supabase
    .from('students')
    .upsert([payload])
    .select()
    .maybeSingle();

  if (error) {
    console.error('Error saving student:', JSON.stringify(error, null, 2));
    return null;
  }
  if (!data) return null;
  return mapStudentFromDB(data);
};

export const deleteStudent = async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', id);
    
    if (error) {
        console.error('Error deleting student:', JSON.stringify(error, null, 2));
        return false;
    }
    return true;
};

export const getActivities = async (): Promise<Activity[]> => {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .order('date', { ascending: true });

  if (error) {
    if (isTableMissingError(error)) {
        console.warn('Supabase: "activities" table missing. Please run the SQL setup script.');
        return [];
    }
    console.error('Error fetching activities:', JSON.stringify(error, null, 2));
    return [];
  }
  return (data || []).map(mapActivityFromDB);
};

export const getActivity = async (id: string): Promise<Activity | null> => {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('Error fetching activity:', JSON.stringify(error, null, 2));
    return null;
  }
  if (!data) return null;
  return mapActivityFromDB(data);
};

export const saveActivity = async (activity: Partial<Activity>): Promise<Activity | null> => {
  // Construct strict payload
  const payload: any = {
    title: activity.title,
    date: activity.date,
    description: activity.description,
    image_url: activity.imageUrl,
    pdf_url: activity.pdfUrl
  };

  // Remove undefined keys to prevent DB errors
  Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);

  // Log payload size for debugging
  if (payload.image_url) console.log(`Payload: Sending Image (${payload.image_url.length} chars)`);
  if (payload.pdf_url) console.log(`Payload: Sending PDF (${payload.pdf_url.length} chars)`);

  let resultData = null;
  let errorObj = null;

  if (activity.id) {
    // UPDATE
    console.log(`Attempting update for Activity ID: ${activity.id}`);
    const { data, error } = await supabase
      .from('activities')
      .update(payload)
      .eq('id', activity.id)
      .select()
      .maybeSingle();
      
    errorObj = error;
    resultData = data;
  } else {
    // INSERT
    console.log("Attempting insert new Activity");
    const { data, error } = await supabase
      .from('activities')
      .insert([payload])
      .select()
      .maybeSingle();
      
    errorObj = error;
    resultData = data;
  }

  if (errorObj) {
    const err = errorObj as any;
    console.error('Error saving activity:', JSON.stringify(err, null, 2));
    
    if (err.code === '42P01') {
        alert("Database Error: 'activities' table missing. Please run the SQL setup script.");
    } else if (err.code === '42501') {
        alert("Permission Denied: RLS policy is blocking the save. Please check Supabase settings.");
    } else {
        alert(`Database Error: ${err.message || 'Unknown error'}`);
    }
    return null;
  }
  
  if (!resultData) {
      console.error("Save failed: No data returned from Supabase.");
      alert(
          "UPDATE FAILED: The database rejected the change.\n\n" +
          "This is almost certainly a Row Level Security (RLS) issue.\n" +
          "Supabase often blocks UPDATES by default while allowing INSERTS.\n\n" +
          "TO FIX:\n" +
          "1. Go to Supabase > SQL Editor\n" +
          "2. Run this command:\n" +
          "   alter table activities disable row level security;"
      );
      return null;
  }
  
  return mapActivityFromDB(resultData);
};

export const deleteActivity = async (id: string): Promise<boolean> => {
  const { error } = await supabase
    .from('activities')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting activity:', JSON.stringify(error, null, 2));
    return false;
  }
  return true;
};