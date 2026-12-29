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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      account_requests: {
        Row: {
          created_at: string
          id: string
          kind: string
          resolution_note: string | null
          resolved_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          resolution_note?: string | null
          resolved_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          resolution_note?: string | null
          resolved_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_log: {
        Row: {
          action: string
          created_at: string
          detail: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          detail?: string | null
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          detail?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_log: {
        Row: {
          action: string
          admin_id: string | null
          created_at: string
          detail: NonNullable<Json>
          prev_hash: string
          reason: string
          row_hash: string
          seq: number
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          prev_hash?: string
          reason?: string
          row_hash?: string
          seq?: never
          target_id?: string
          target_type?: string
        }
        Update: {
          action?: string
          admin_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          prev_hash?: string
          reason?: string
          row_hash?: string
          seq?: never
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      admin_backup_codes: {
        Row: {
          code_hash: string
          created_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_config: {
        Row: {
          admin_email: string
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_email: string
          id?: boolean
          updated_at?: string
        }
        Update: {
          admin_email?: string
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      case_documents: {
        Row: {
          case_id: string | null
          created_at: string
          file_name: string
          id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          created_at?: string
          file_name: string
          id?: string
          mime_type?: string
          size_bytes: number
          storage_path: string
          user_id: string
        }
        Update: {
          case_id?: string | null
          created_at?: string
          file_name?: string
          id?: string
          mime_type?: string
          size_bytes?: number
          storage_path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      case_invoices: {
        Row: {
          amount: number
          case_id: string
          created_at: string
          currency: string
          description: string
          due_on: string | null
          id: string
          issued_on: string
          kind: string
          number: string
          paid_on: string | null
          refund_reason: string | null
          refunded_on: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          case_id: string
          created_at?: string
          currency?: string
          description?: string
          due_on?: string | null
          id?: string
          issued_on?: string
          kind: string
          number: string
          paid_on?: string | null
          refund_reason?: string | null
          refunded_on?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          case_id?: string
          created_at?: string
          currency?: string
          description?: string
          due_on?: string | null
          id?: string
          issued_on?: string
          kind?: string
          number?: string
          paid_on?: string | null
          refund_reason?: string | null
          refunded_on?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_invoices_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_invoices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      case_messages: {
        Row: {
          body: string
          case_id: string
          created_at: string
          id: string
          sender: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          case_id: string
          created_at?: string
          id?: string
          sender?: string
          user_id: string
        }
        Update: {
          body?: string
          case_id?: string
          created_at?: string
          id?: string
          sender?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_messages_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      case_notes: {
        Row: {
          body: string
          case_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          case_id: string
          created_at?: string
          id?: string
        }
        Update: {
          body?: string
          case_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_notes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_status_history: {
        Row: {
          case_id: string
          created_at: string
          evidence: string
          from_status: string
          id: string
          to_status: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          evidence: string
          from_status: string
          id?: string
          to_status: string
        }
        Update: {
          case_id?: string
          created_at?: string
          evidence?: string
          from_status?: string
          id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_status_history_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_steps: {
        Row: {
          case_id: string
          completed_at: string | null
          created_at: string
          detail: string | null
          due_date: string | null
          id: string
          kind: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          completed_at?: string | null
          created_at?: string
          detail?: string | null
          due_date?: string | null
          id?: string
          kind?: string
          title: string
          user_id: string
        }
        Update: {
          case_id?: string
          completed_at?: string | null
          created_at?: string
          detail?: string | null
          due_date?: string | null
          id?: string
          kind?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_steps_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_steps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          agreed_fee: string | null
          amount_lost: number | null
          currency: string
          date_reported: string
          id: string
          incident_date: string | null
          officer_name: string | null
          officer_role: string | null
          reference: string
          scam_type: string
          status: string
          summary: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agreed_fee?: string | null
          amount_lost?: number | null
          currency?: string
          date_reported?: string
          id?: string
          incident_date?: string | null
          officer_name?: string | null
          officer_role?: string | null
          reference?: string
          scam_type: string
          status?: string
          summary: string
          updated_at?: string
          user_id: string
        }
        Update: {
          agreed_fee?: string | null
          amount_lost?: number | null
          currency?: string
          date_reported?: string
          id?: string
          incident_date?: string | null
          officer_name?: string | null
          officer_role?: string | null
          reference?: string
          scam_type?: string
          status?: string
          summary?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      complaints: {
        Row: {
          complainant_contact: string
          complainant_name: string
          created_at: string
          due_on: string | null
          id: string
          received_on: string
          reference: string
          resolution: string | null
          status: string
          summary: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          complainant_contact?: string
          complainant_name: string
          created_at?: string
          due_on?: string | null
          id?: string
          received_on?: string
          reference?: string
          resolution?: string | null
          status?: string
          summary: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          complainant_contact?: string
          complainant_name?: string
          created_at?: string
          due_on?: string | null
          id?: string
          received_on?: string
          reference?: string
          resolution?: string | null
          status?: string
          summary?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_requests: {
        Row: {
          consent_given_at: string
          created_at: string
          email: string
          id: string
          message: string
          name: string
          scam_type: string
        }
        ComputedFields: never
        Insert: {
          consent_given_at?: string
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          scam_type: string
        }
        Update: {
          consent_given_at?: string
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          scam_type?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          avatar_url: string
          country: string
          created_at: string
          full_name: string
          id: string
          notify_case_updates: boolean
          notify_messages: boolean
          phone: string
          profile_pin: string
          suspended_at: string | null
          suspended_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string
          country?: string
          created_at?: string
          full_name?: string
          id: string
          notify_case_updates?: boolean
          notify_messages?: boolean
          phone?: string
          profile_pin?: string
          suspended_at?: string | null
          suspended_reason?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string
          country?: string
          created_at?: string
          full_name?: string
          id?: string
          notify_case_updates?: boolean
          notify_messages?: boolean
          phone?: string
          profile_pin?: string
          suspended_at?: string | null
          suspended_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      admin_audit_hash: {
        Args: {
          _prev: string
          r: Omit<
            Database["public"]["Tables"]["admin_audit_log"]["Row"],
            Database["public"]["Tables"]["admin_audit_log"]["ComputedFields"]
          >
        }
        Returns: string
      }
      admin_audit_verify: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          case_id: string
          client_name: string
          last_at: string
          last_body: string
          last_sender: string
          reference: string
        }[]
      }
      admin_gate: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_list_users: {
        Args: {
          _limit: number
          _offset: number
          _search: string
          _status: string
        }
        Returns: {
          country: string
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string
          status: string
          total: number
        }[]
      }
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      client_access_status: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      mfa_satisfied: { Args: Record<PropertyKey, never>; Returns: boolean }
      verify_profile_pin: { Args: { _pin: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin"],
    },
  },
} as const
