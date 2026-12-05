/**
 * Database types in the shape produced by `supabase gen types`, written by
 * hand to match `supabase/migrations/`. Update both together.
 */

export type Database = {
  public: {
    Tables: {
      courses: {
        Row: {
          id: string;
          title: string;
          share_code: string;
          admin_token_hash: string;
          status: "draft" | "published";
          generation_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          share_code: string;
          admin_token_hash: string;
          status?: "draft" | "published";
          generation_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          share_code?: string;
          admin_token_hash?: string;
          status?: "draft" | "published";
          generation_count?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      documents: {
        Row: {
          id: string;
          course_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          storage_path?: string;
          file_name?: string;
          mime_type?: string;
          size_bytes?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          course_id: string;
          prompt: string;
          choices: string[];
          correct_index: number;
          explanation: string;
          difficulty: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          prompt: string;
          choices: string[];
          correct_index: number;
          explanation?: string;
          difficulty: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          prompt?: string;
          choices?: string[];
          correct_index?: number;
          explanation?: string;
          difficulty?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      players: {
        Row: {
          id: string;
          course_id: string;
          nickname: string;
          token_hash: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          nickname: string;
          token_hash: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          nickname?: string;
          token_hash?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      runs: {
        Row: {
          id: string;
          player_id: string;
          course_id: string;
          game_id: string;
          points: number;
          question_ids: string[];
          started_at: string;
        };
        Insert: {
          id?: string;
          player_id: string;
          course_id: string;
          game_id: string;
          points?: number;
          question_ids?: string[];
          started_at?: string;
        };
        Update: {
          id?: string;
          player_id?: string;
          course_id?: string;
          game_id?: string;
          points?: number;
          question_ids?: string[];
          started_at?: string;
        };
        Relationships: [];
      };
      answers: {
        Row: {
          id: string;
          run_id: string;
          question_id: string;
          choice_index: number;
          is_correct: boolean;
          elapsed_ms: number;
          points: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          run_id: string;
          question_id: string;
          choice_index: number;
          is_correct: boolean;
          elapsed_ms: number;
          points: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          run_id?: string;
          question_id?: string;
          choice_index?: number;
          is_correct?: boolean;
          elapsed_ms?: number;
          points?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      scores: {
        Row: {
          course_id: string;
          player_id: string;
          nickname: string;
          game_id: string;
          best_points: number;
          updated_at: string;
        };
        Insert: {
          course_id: string;
          player_id: string;
          nickname: string;
          game_id: string;
          best_points?: number;
          updated_at?: string;
        };
        Update: {
          course_id?: string;
          player_id?: string;
          nickname?: string;
          game_id?: string;
          best_points?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      record_answer: {
        Args: {
          p_run_id: string;
          p_question_id: string;
          p_choice_index: number;
          p_is_correct: boolean;
          p_elapsed_ms: number;
          p_points: number;
          /** Wrong answers after which the run is over; `null` when the game has no limit. */
          p_max_wrong: number | null;
        };
        Returns: number;
      };
      claim_generation_slot: {
        Args: { p_course_id: string; p_max: number };
        Returns: boolean;
      };
      is_course_published: {
        Args: { p_course_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

type PublicTables = Database["public"]["Tables"];

/** A row of `courses`. */
export type CourseRow = PublicTables["courses"]["Row"];
/** A row of `documents`. */
export type DocumentRow = PublicTables["documents"]["Row"];
/** A row of `questions`. */
export type QuestionRow = PublicTables["questions"]["Row"];
/** A row of `players`. */
export type PlayerRow = PublicTables["players"]["Row"];
/** A row of `runs`. */
export type RunRow = PublicTables["runs"]["Row"];
/** A row of `answers`. */
export type AnswerRow = PublicTables["answers"]["Row"];
/** A row of `scores`. */
export type ScoreRow = PublicTables["scores"]["Row"];
