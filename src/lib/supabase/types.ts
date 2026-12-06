/**
 * Database types in the shape produced by `supabase gen types`, written by
 * hand to match `supabase/migrations/`. Update both together.
 */

import type { AnswerFormat } from "@/lib/config/answers";

export type Database = {
  public: {
    Tables: {
      accounts: {
        Row: {
          id: string;
          email: string;
          display_name: string;
          password_hash: string;
          /** Whether the account may create courses of its own. */
          can_create_courses: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          display_name: string;
          password_hash: string;
          can_create_courses?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          display_name?: string;
          password_hash?: string;
          can_create_courses?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          id: string;
          account_id: string;
          token_hash: string;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          account_id: string;
          token_hash: string;
          expires_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          account_id?: string;
          token_hash?: string;
          expires_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      courses: {
        Row: {
          id: string;
          title: string;
          share_code: string;
          admin_token_hash: string;
          status: "draft" | "published";
          generation_count: number;
          created_at: string;
          owner_id: string | null;
          visibility: "private" | "public";
          subject: string | null;
          level: string | null;
          description: string;
          allow_remix: boolean;
          forked_from: string | null;
          overview: string;
          disabled_games: string[];
          /** One of GAME_SPEEDS; absent until migration 20261207110000 is applied. */
          game_speed: string;
          /** Path of the cover image in the course-covers bucket; null shows the subject illustration. */
          cover_path: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          share_code: string;
          admin_token_hash: string;
          status?: "draft" | "published";
          generation_count?: number;
          created_at?: string;
          owner_id?: string | null;
          visibility?: "private" | "public";
          subject?: string | null;
          level?: string | null;
          description?: string;
          allow_remix?: boolean;
          forked_from?: string | null;
          overview?: string;
          disabled_games?: string[];
          game_speed?: string;
          cover_path?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          share_code?: string;
          admin_token_hash?: string;
          status?: "draft" | "published";
          generation_count?: number;
          created_at?: string;
          owner_id?: string | null;
          visibility?: "private" | "public";
          subject?: string | null;
          level?: string | null;
          description?: string;
          allow_remix?: boolean;
          forked_from?: string | null;
          overview?: string;
          disabled_games?: string[];
          game_speed?: string;
          cover_path?: string | null;
        };
        Relationships: [];
      };
      lessons: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          summary: string;
          key_points: string[];
          example: string;
          pitfall: string;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          title: string;
          summary?: string;
          key_points?: string[];
          example?: string;
          pitfall?: string;
          position?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          title?: string;
          summary?: string;
          key_points?: string[];
          example?: string;
          pitfall?: string;
          position?: number;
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
          /** Difficulty level, 0..10. */
          difficulty: number;
          created_at: string;
          lesson_id: string | null;
          choice_explanations: string[];
          answer_format: AnswerFormat;
        };
        Insert: {
          id?: string;
          course_id: string;
          prompt: string;
          choices: string[];
          correct_index: number;
          explanation?: string;
          /** Difficulty level, 0..10. */
          difficulty: number;
          created_at?: string;
          lesson_id?: string | null;
          choice_explanations?: string[];
          answer_format?: AnswerFormat;
        };
        Update: {
          id?: string;
          course_id?: string;
          prompt?: string;
          choices?: string[];
          correct_index?: number;
          explanation?: string;
          /** Difficulty level, 0..10. */
          difficulty?: number;
          created_at?: string;
          lesson_id?: string | null;
          choice_explanations?: string[];
          answer_format?: AnswerFormat;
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
          /** `null` when the student typed the answer. */
          choice_index: number | null;
          /** Set instead of `choice_index` when the student typed the answer. */
          typed_answer: string | null;
          is_correct: boolean;
          elapsed_ms: number;
          points: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          run_id: string;
          question_id: string;
          choice_index?: number | null;
          typed_answer?: string | null;
          is_correct: boolean;
          elapsed_ms: number;
          points: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          run_id?: string;
          question_id?: string;
          choice_index?: number | null;
          typed_answer?: string | null;
          is_correct?: boolean;
          elapsed_ms?: number;
          points?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      course_favorites: {
        Row: {
          account_id: string;
          course_id: string;
          created_at: string;
        };
        Insert: {
          account_id: string;
          course_id: string;
          created_at?: string;
        };
        Update: {
          account_id?: string;
          course_id?: string;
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
      submit_choice_answer: {
        Args: {
          p_run_id: string;
          p_player_id: string;
          /** SHA-256 of the player token. */
          p_token_hash: string;
          p_question_id: string;
          /** `null` for a timeout. */
          p_choice_index: number | null;
          p_elapsed_ms: number;
          /** Points of a right answer: 11 values, index difficulty + 1, levels 0..10. */
          p_points_by_level: number[];
          /** Games whose runs take choices. */
          p_choice_games: string[];
          p_limited_game: string;
          p_max_wrong: number;
        };
        Returns: SubmitChoiceAnswerOutcome;
      };
      record_answer: {
        Args: {
          p_run_id: string;
          p_question_id: string;
          /** `null` when the student typed the answer. */
          p_choice_index: number | null;
          p_is_correct: boolean;
          p_elapsed_ms: number;
          p_points: number;
          /** Wrong answers after which the run is over; `null` when the game has no limit. */
          p_max_wrong: number | null;
          /** What the student typed, when the answer was not a choice. */
          p_typed_answer?: string | null;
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
      list_public_courses: {
        Args: {
          p_search: string | null;
          p_subject: string | null;
          p_level: string | null;
          p_sort: "popular" | "recent";
          p_limit: number;
          p_offset: number;
          /** Marks `is_favorite` for this account; `null` for a visitor. */
          p_account_id?: string | null;
          /** Keeps only the courses this account saved as favorites. */
          p_favorites_only?: boolean;
        };
        Returns: {
          id: string;
          title: string;
          share_code: string;
          subject: string;
          level: string;
          description: string;
          author_name: string;
          allow_remix: boolean;
          question_count: number;
          player_count: number;
          remix_count: number;
          created_at: string;
          is_favorite: boolean;
          cover_path: string | null;
        }[];
      };
      list_player_mistakes: {
        Args: { p_player_id: string };
        Returns: string[];
      };
      fork_course: {
        Args: {
          p_source_id: string;
          p_owner_id: string;
          p_share_code: string;
          p_admin_token_hash: string;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

type PublicTables = Database["public"]["Tables"];

/** A row of `accounts`. */
export type AccountRow = PublicTables["accounts"]["Row"];
/** A row of `sessions`. */
export type SessionRow = PublicTables["sessions"]["Row"];
/** A row of `courses`. */
export type CourseRow = PublicTables["courses"]["Row"];
/** A row of `lessons`. */
export type LessonRow = PublicTables["lessons"]["Row"];
/**
 * What `submit_choice_answer` returns (a jsonb object): a refusal code, or the
 * verdict with the question's lesson row.
 */
export type SubmitChoiceAnswerOutcome =
  | { error: "bad_player" | "run_not_found" | "question_not_found" | "choice_not_allowed" }
  | {
      correct: boolean;
      correct_index: number;
      explanation: string;
      choice_explanation: string;
      points: number;
      run_points: number;
      lesson: LessonRow | null;
    };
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
/** A row returned by `list_public_courses`. */
export type PublicCourseRow =
  Database["public"]["Functions"]["list_public_courses"]["Returns"][number];
