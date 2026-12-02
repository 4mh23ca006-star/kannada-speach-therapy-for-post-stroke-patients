export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      agent_insights: {
        Row: {
          agent_kind: string
          created_at: string
          id: string
          patient_id: string | null
          payload: Json
          prompt: string | null
        }
        Insert: {
          agent_kind: string
          created_at?: string
          id?: string
          patient_id?: string | null
          payload: Json
          prompt?: string | null
        }
        Update: {
          agent_kind?: string
          created_at?: string
          id?: string
          patient_id?: string | null
          payload?: Json
          prompt?: string | null
        }
        Relationships: []
      }
      appointments: {
        Row: {
          created_at: string
          end_time: string
          id: string
          meeting_room_id: string | null
          mode: string
          notes: string | null
          patient_id: string
          patient_joined_at: string | null
          reminder_sent_at: string | null
          start_time: string
          status: string
          therapist_joined_at: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_time: string
          id?: string
          meeting_room_id?: string | null
          mode?: string
          notes?: string | null
          patient_id: string
          patient_joined_at?: string | null
          reminder_sent_at?: string | null
          start_time: string
          status?: string
          therapist_joined_at?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_time?: string
          id?: string
          meeting_room_id?: string | null
          mode?: string
          notes?: string | null
          patient_id?: string
          patient_joined_at?: string | null
          reminder_sent_at?: string | null
          start_time?: string
          status?: string
          therapist_joined_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      intake_assessments: {
        Row: {
          assessment_type: string
          created_at: string
          id: string
          patient_id: string
          responses: Json
          score: number | null
          severity: string | null
        }
        Insert: {
          assessment_type: string
          created_at?: string
          id?: string
          patient_id: string
          responses: Json
          score?: number | null
          severity?: string | null
        }
        Update: {
          assessment_type?: string
          created_at?: string
          id?: string
          patient_id?: string
          responses?: Json
          score?: number | null
          severity?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "intake_assessments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          assessments_enabled: boolean
          created_at: string
          email_enabled: boolean
          in_app_enabled: boolean
          messages_enabled: boolean
          progress_enabled: boolean
          quiet_hours_end: number | null
          quiet_hours_start: number | null
          reminders_enabled: boolean
          toast_enabled: boolean
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
        }
        Insert: {
          assessments_enabled?: boolean
          created_at?: string
          email_enabled?: boolean
          in_app_enabled?: boolean
          messages_enabled?: boolean
          progress_enabled?: boolean
          quiet_hours_end?: number | null
          quiet_hours_start?: number | null
          reminders_enabled?: boolean
          toast_enabled?: boolean
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean
        }
        Update: {
          assessments_enabled?: boolean
          created_at?: string
          email_enabled?: boolean
          in_app_enabled?: boolean
          messages_enabled?: boolean
          progress_enabled?: boolean
          quiet_hours_end?: number | null
          quiet_hours_start?: number | null
          reminders_enabled?: boolean
          toast_enabled?: boolean
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Relationships: []
      }
      notification_templates: {
        Row: {
          active: boolean
          category: string
          closing_en: string | null
          closing_kn: string | null
          created_at: string
          id: string
          next_steps_en: Json
          next_steps_kn: Json
          severity: string
          therapist_id: string
          tone_en: string | null
          tone_kn: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          category: string
          closing_en?: string | null
          closing_kn?: string | null
          created_at?: string
          id?: string
          next_steps_en?: Json
          next_steps_kn?: Json
          severity: string
          therapist_id: string
          tone_en?: string | null
          tone_kn?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          closing_en?: string | null
          closing_kn?: string | null
          created_at?: string
          id?: string
          next_steps_en?: Json
          next_steps_kn?: Json
          severity?: string
          therapist_id?: string
          tone_en?: string | null
          tone_kn?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          meta: Json
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          meta?: Json
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          meta?: Json
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      patients: {
        Row: {
          address: string | null
          age: number | null
          allergies: string | null
          assigned_therapist_id: string | null
          avatar_url: string | null
          condition: string | null
          created_at: string
          date_of_birth: string | null
          email: string
          emergency_contact: string | null
          gender: string | null
          id: string
          medical_history: string | null
          name: string
          phone: string | null
          preferred_language: string | null
          therapist_notes: string | null
          treatment_plan: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          age?: number | null
          allergies?: string | null
          assigned_therapist_id?: string | null
          avatar_url?: string | null
          condition?: string | null
          created_at?: string
          date_of_birth?: string | null
          email: string
          emergency_contact?: string | null
          gender?: string | null
          id: string
          medical_history?: string | null
          name: string
          phone?: string | null
          preferred_language?: string | null
          therapist_notes?: string | null
          treatment_plan?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          age?: number | null
          allergies?: string | null
          assigned_therapist_id?: string | null
          avatar_url?: string | null
          condition?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string
          emergency_contact?: string | null
          gender?: string | null
          id?: string
          medical_history?: string | null
          name?: string
          phone?: string | null
          preferred_language?: string | null
          therapist_notes?: string | null
          treatment_plan?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patients_assigned_therapist_id_fkey"
            columns: ["assigned_therapist_id"]
            isOneToOne: false
            referencedRelation: "therapist_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_plans: {
        Row: {
          active: boolean
          created_at: string
          days: Json
          id: string
          patient_id: string
          source: string
          therapist_id: string
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          days?: Json
          id?: string
          patient_id: string
          source?: string
          therapist_id: string
          title?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          days?: Json
          id?: string
          patient_id?: string
          source?: string
          therapist_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      practice_words: {
        Row: {
          category: string | null
          created_at: string
          created_by: string
          emoji: string | null
          id: string
          notes: string | null
          target_patient_id: string | null
          translation: string | null
          transliteration: string | null
          updated_at: string
          word: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by: string
          emoji?: string | null
          id?: string
          notes?: string | null
          target_patient_id?: string | null
          translation?: string | null
          transliteration?: string | null
          updated_at?: string
          word: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string
          emoji?: string | null
          id?: string
          notes?: string | null
          target_patient_id?: string | null
          translation?: string | null
          transliteration?: string | null
          updated_at?: string
          word?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          body: string | null
          created_at: string
          created_by: string | null
          dismissed_at: string | null
          id: string
          kind: string
          patient_id: string
          scheduled_at: string
          sent_at: string | null
          title: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          dismissed_at?: string | null
          id?: string
          kind?: string
          patient_id: string
          scheduled_at: string
          sent_at?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          dismissed_at?: string | null
          id?: string
          kind?: string
          patient_id?: string
          scheduled_at?: string
          sent_at?: string | null
          title?: string
        }
        Relationships: []
      }
      secure_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          patient_id: string
          read_at: string | null
          sender_id: string
          sender_role: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          patient_id: string
          read_at?: string | null
          sender_id: string
          sender_role: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          patient_id?: string
          read_at?: string | null
          sender_id?: string
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "secure_messages_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      soap_notes: {
        Row: {
          appointment_id: string | null
          assessment: string | null
          created_at: string
          id: string
          objective: string | null
          patient_id: string
          plan: string | null
          signature_name: string | null
          signed: boolean
          signed_at: string | null
          subjective: string | null
          therapist_id: string
          updated_at: string
        }
        Insert: {
          appointment_id?: string | null
          assessment?: string | null
          created_at?: string
          id?: string
          objective?: string | null
          patient_id: string
          plan?: string | null
          signature_name?: string | null
          signed?: boolean
          signed_at?: string | null
          subjective?: string | null
          therapist_id: string
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          assessment?: string | null
          created_at?: string
          id?: string
          objective?: string | null
          patient_id?: string
          plan?: string | null
          signature_name?: string | null
          signed?: boolean
          signed_at?: string | null
          subjective?: string | null
          therapist_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "soap_notes_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soap_notes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      speech_attempts: {
        Row: {
          accuracy_score: number | null
          band: string | null
          category: string
          composite_score: number | null
          created_at: string
          exercise_id: string
          exercise_text: string
          feedback_text: string | null
          grammar_issues: Json | null
          id: string
          is_correct: boolean | null
          patient_id: string
          session_id: string | null
          spoken_text: string | null
          tips: Json | null
          word_diff: Json | null
        }
        Insert: {
          accuracy_score?: number | null
          band?: string | null
          category: string
          composite_score?: number | null
          created_at?: string
          exercise_id: string
          exercise_text: string
          feedback_text?: string | null
          grammar_issues?: Json | null
          id?: string
          is_correct?: boolean | null
          patient_id: string
          session_id?: string | null
          spoken_text?: string | null
          tips?: Json | null
          word_diff?: Json | null
        }
        Update: {
          accuracy_score?: number | null
          band?: string | null
          category?: string
          composite_score?: number | null
          created_at?: string
          exercise_id?: string
          exercise_text?: string
          feedback_text?: string | null
          grammar_issues?: Json | null
          id?: string
          is_correct?: boolean | null
          patient_id?: string
          session_id?: string | null
          spoken_text?: string | null
          tips?: Json | null
          word_diff?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "speech_attempts_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "speech_attempts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "therapy_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_assessments: {
        Row: {
          category: string
          created_at: string
          id: string
          language: string
          max_score: number | null
          notes: string | null
          patient_id: string
          score: number | null
          severity: string | null
          therapist_id: string
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          id?: string
          language?: string
          max_score?: number | null
          notes?: string | null
          patient_id: string
          score?: number | null
          severity?: string | null
          therapist_id: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          language?: string
          max_score?: number | null
          notes?: string | null
          patient_id?: string
          score?: number | null
          severity?: string | null
          therapist_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "therapist_assessments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_directory: {
        Row: {
          bio: string | null
          hours: string | null
          id: string
          name: string
          role: string | null
          updated_at: string
        }
        Insert: {
          bio?: string | null
          hours?: string | null
          id: string
          name: string
          role?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          hours?: string | null
          id?: string
          name?: string
          role?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      therapist_profiles: {
        Row: {
          bio: string | null
          created_at: string
          email: string | null
          hours: string | null
          id: string
          name: string
          phone: string | null
          role: string | null
          updated_at: string
        }
        Insert: {
          bio?: string | null
          created_at?: string
          email?: string | null
          hours?: string | null
          id?: string
          name: string
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          created_at?: string
          email?: string | null
          hours?: string | null
          id?: string
          name?: string
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      therapy_sessions: {
        Row: {
          created_at: string
          end_time: string | null
          id: string
          patient_id: string
          start_time: string
          status: string
        }
        Insert: {
          created_at?: string
          end_time?: string | null
          id?: string
          patient_id: string
          start_time?: string
          status?: string
        }
        Update: {
          created_at?: string
          end_time?: string | null
          id?: string
          patient_id?: string
          start_time?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "therapy_sessions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "patient" | "therapist"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["patient", "therapist"],
    },
  },
} as const
