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
      kommenszlapf_profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      kommenszlapf_sync_requests: {
        Row: {
          app: string
          created_at: string
          device_id: string
          id: string
          request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app: string
          created_at?: string
          device_id: string
          id?: string
          request_id: string
          user_id: string
        }
        Update: {
          app?: string
          created_at?: string
          device_id?: string
          id?: string
          request_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kommenszlapf_sync_requests_account_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      kommenszlapf_user_data: {
        Row: {
          app: string
          change_id: string | null
          client_ts: string
          created_at: string
          deleted: boolean
          device_id: string | null
          id: string
          key: string
          rev: number
          updated_at: string
          user_id: string
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          app: string
          change_id?: string | null
          client_ts?: string
          created_at?: string
          deleted?: boolean
          device_id?: string | null
          id?: string
          key: string
          rev?: number
          updated_at?: string
          user_id: string
          value?: Json | null
        }
        Update: {
          app?: string
          change_id?: string | null
          client_ts?: string
          created_at?: string
          deleted?: boolean
          device_id?: string | null
          id?: string
          key?: string
          rev?: number
          updated_at?: string
          user_id?: string
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "kommenszlapf_user_data_account_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      noventrum_state: {
        Row: {
          data: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "noventrum_state_account_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      taskburst_notifications: {
        Row: {
          alert_at: string
          created_at: string
          description: string
          entity_key: string
          id: string
          linked_entity_key: string | null
          read_at: string | null
          reminder_id: string | null
          title: string
          updated_at: string
          urgency: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_at: string
          created_at?: string
          description?: string
          entity_key: string
          id?: string
          linked_entity_key?: string | null
          read_at?: string | null
          reminder_id?: string | null
          title: string
          updated_at?: string
          urgency?: string
          user_id: string
        }
        Update: {
          alert_at?: string
          created_at?: string
          description?: string
          entity_key?: string
          id?: string
          linked_entity_key?: string | null
          read_at?: string | null
          reminder_id?: string | null
          title?: string
          updated_at?: string
          urgency?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "taskburst_notifications_account_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "taskburst_notifications_reminder_id_fkey"
            columns: ["reminder_id"]
            isOneToOne: false
            referencedRelation: "taskburst_reminders"
            referencedColumns: ["id"]
          },
        ]
      }
      taskburst_push_devices: {
        Row: {
          created_at: string
          device_id: string
          enabled: boolean
          id: string
          origin: string
          preferences: NonNullable<Json>
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          enabled?: boolean
          id?: string
          origin: string
          preferences?: NonNullable<Json>
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          enabled?: boolean
          id?: string
          origin?: string
          preferences?: NonNullable<Json>
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "taskburst_push_devices_account_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      taskburst_push_queue: {
        Row: {
          alert_at: string
          attempts: number
          created_at: string
          device_id: string
          entity_key: string
          id: string
          kind: string
          next_attempt_at: string
          path: string
          sent_at: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_at: string
          attempts?: number
          created_at?: string
          device_id: string
          entity_key: string
          id?: string
          kind: string
          next_attempt_at?: string
          path?: string
          sent_at?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          alert_at?: string
          attempts?: number
          created_at?: string
          device_id?: string
          entity_key?: string
          id?: string
          kind?: string
          next_attempt_at?: string
          path?: string
          sent_at?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "taskburst_push_queue_account_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "taskburst_push_queue_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "taskburst_push_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      taskburst_reminders: {
        Row: {
          alert_times: string[]
          created_at: string
          description: string
          entity_key: string | null
          id: string
          title: string
          updated_at: string
          urgency: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_times: string[]
          created_at?: string
          description?: string
          entity_key?: string | null
          id?: string
          title: string
          updated_at?: string
          urgency?: string
          user_id: string
        }
        Update: {
          alert_times?: string[]
          created_at?: string
          description?: string
          entity_key?: string | null
          id?: string
          title?: string
          updated_at?: string
          urgency?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "taskburst_reminders_account_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      taskburst_sync_requests: {
        Row: {
          app: string | null
          created_at: string | null
          device_id: string | null
          id: string | null
          request_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          app?: string | null
          created_at?: string | null
          device_id?: string | null
          id?: string | null
          request_id?: string | null
          user_id?: string | null
        }
        Update: {
          app?: string | null
          created_at?: string | null
          device_id?: string | null
          id?: string | null
          request_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kommenszlapf_sync_requests_account_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      taskburst_user_data: {
        Row: {
          app: string | null
          change_id: string | null
          client_ts: string | null
          created_at: string | null
          deleted: boolean | null
          device_id: string | null
          id: string | null
          key: string | null
          rev: number | null
          updated_at: string | null
          user_id: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          app?: string | null
          change_id?: string | null
          client_ts?: string | null
          created_at?: string | null
          deleted?: boolean | null
          device_id?: string | null
          id?: string | null
          key?: string | null
          rev?: number | null
          updated_at?: string | null
          user_id?: string | null
          value?: Json | null
        }
        Update: {
          app?: string | null
          change_id?: string | null
          client_ts?: string | null
          created_at?: string | null
          deleted?: boolean | null
          device_id?: string | null
          id?: string | null
          key?: string | null
          rev?: number | null
          updated_at?: string | null
          user_id?: string | null
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "kommenszlapf_user_data_account_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "kommenszlapf_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Functions: {
      kommenszlapf_cleanup_unverified: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      kommenszlapf_sync_gc: { Args: { p_app: string }; Returns: undefined }
      kommenszlapf_sync_pull: {
        Args: { p_app: string; p_limit?: number; p_since?: number }
        Returns: Json
      }
      kommenszlapf_sync_push: {
        Args: { p_app: string; p_changes: Json; p_device: string }
        Returns: Json
      }
      taskburst_arm_dispatch: {
        Args: { p_key: string; p_url: string }
        Returns: undefined
      }
      taskburst_disarm_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      taskburst_queue_reminder: {
        Args: { p_reminder: string }
        Returns: undefined
      }
      taskburst_replace_push_queue: {
        Args: { p_device: string; p_items: Json }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
