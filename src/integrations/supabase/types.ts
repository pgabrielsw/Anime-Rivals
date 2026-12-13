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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      blind_rankings: {
        Row: {
          created_at: string
          id: string
          ranking_data: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ranking_data: NonNullable<Json>
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          ranking_data?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      hot_take_reactions: {
        Row: {
          created_at: string
          hot_take_id: string
          id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hot_take_id: string
          id?: string
          type: string
          user_id?: string
        }
        Update: {
          created_at?: string
          hot_take_id?: string
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hot_take_reactions_hot_take_id_fkey"
            columns: ["hot_take_id"]
            isOneToOne: false
            referencedRelation: "hot_takes"
            referencedColumns: ["id"]
          },
        ]
      }
      hot_takes: {
        Row: {
          anime_genre: string | null
          anime_id: string
          anime_image: string
          anime_title: string
          anime_year: number | null
          comment: string
          created_at: string
          id: string
          rating: number
          tag: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anime_genre?: string | null
          anime_id: string
          anime_image?: string
          anime_title: string
          anime_year?: number | null
          comment?: string
          created_at?: string
          id?: string
          rating: number
          tag: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          anime_genre?: string | null
          anime_id?: string
          anime_image?: string
          anime_title?: string
          anime_year?: number | null
          comment?: string
          created_at?: string
          id?: string
          rating?: number
          tag?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      blind_ranking_champions: {
        Row: {
          anime_genre: string | null
          anime_id: string | null
          anime_image: string | null
          anime_title: string | null
          first_place_count: number | null
          last_crowned_at: string | null
          player_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      hot_take_feed: {
        Row: {
          agree_count: number | null
          anime_genre: string | null
          anime_id: string | null
          anime_image: string | null
          anime_title: string | null
          anime_year: number | null
          avatar_url: string | null
          comment: string | null
          created_at: string | null
          disagree_count: number | null
          id: string | null
          rating: number | null
          tag: string | null
          updated_at: string | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      public_blind_rankings: {
        Row: {
          created_at: string | null
          id: string | null
          ranking_data: Json | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      public_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      champion_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          anime_genre: string
          anime_id: string
          anime_image: string
          anime_title: string
          first_place_count: number
          last_crowned_at: string
          player_count: number
        }[]
      }
      feed_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          agree_count: number
          anime_genre: string
          anime_id: string
          anime_image: string
          anime_title: string
          anime_year: number
          avatar_url: string
          comment: string
          created_at: string
          disagree_count: number
          id: string
          rating: number
          tag: string
          updated_at: string
          user_id: string
          username: string
        }[]
      }
      public_profile_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          created_at: string
          user_id: string
          username: string
        }[]
      }
      public_ranking_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          ranking_data: Json
          user_id: string
        }[]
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
