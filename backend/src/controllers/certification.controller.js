import { supabase } from '../services/supabase.service.js';
import * as certService from '../services/certificate.service.js';
import { v4 as uuidv4 } from 'uuid';

export const getCourses = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('courses')
      .select('*, modules(*)');

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProgress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { moduleId, status } = req.body;

    const { data, error } = await supabase
      .from('user_course_progress')
      .upsert({
        user_id: userId,
        module_id: moduleId,
        status: status || 'completed',
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const takeQuiz = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { courseId, answers } = req.body;

    // 1. Fetch quiz for course
    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select('*, questions(*)')
      .eq('course_id', courseId)
      .single();

    if (quizError || !quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    // 2. Simple grading logic (Placeholder)
    let score = 0;
    quiz.questions.forEach((q, index) => {
      if (answers[q.id] === q.correct_answer) {
        score++;
      }
    });

    const percentage = (score / quiz.questions.length) * 100;
    const passed = percentage >= (quiz.passing_score || 70);

    // 3. Save result
    const { data: result, error } = await supabase
      .from('quiz_results')
      .insert([
        {
          user_id: userId,
          course_id: courseId,
          score: percentage,
          passed,
        },
      ])
      .select()
      .single();

    if (error) return next(error);

    // 4. Generate Certificate if passed
    let certificate = null;
    if (passed) {
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', userId).single();
      const { data: course } = await supabase.from('courses').select('*').eq('id', courseId).single();
      
      const certId = uuidv4();
      const { fileName, filePath } = await certService.generateCertificate(profile, course, certId);
      
      const { data: certRecord } = await supabase
        .from('certificates')
        .insert([{
          id: certId,
          user_id: userId,
          course_id: courseId,
          file_url: filePath, // TODO: Replace with VPS URL
        }])
        .select()
        .single();
      
      certificate = certRecord;
    }

    res.status(200).json({
      success: true,
      data: {
        score: percentage,
        passed,
        certificate,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyCertificates = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('certificates')
      .select('*, courses(title)')
      .eq('user_id', userId);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};
