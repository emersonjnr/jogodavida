export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      app_meta: {
        Row: {
          key: string;
          updated_at: string;
          value: string;
        };
        Insert: {
          key: string;
          updated_at?: string;
          value: string;
        };
        Update: {
          key?: string;
          updated_at?: string;
          value?: string;
        };
        Relationships: [];
      };
      asset_prices: {
        Row: {
          change_pct: number | null;
          close: number;
          price_date: string;
          ticker: string;
        };
        Insert: {
          change_pct?: number | null;
          close: number;
          price_date: string;
          ticker: string;
        };
        Update: {
          change_pct?: number | null;
          close?: number;
          price_date?: string;
          ticker?: string;
        };
        Relationships: [
          {
            foreignKeyName: "asset_prices_ticker_fkey";
            columns: ["ticker"];
            isOneToOne: false;
            referencedRelation: "assets";
            referencedColumns: ["ticker"];
          },
        ];
      };
      assets: {
        Row: {
          active: boolean;
          asset_type: string;
          logo_url: string | null;
          name: string;
          sector: string | null;
          sub_type: string | null;
          subsector: string | null;
          ticker: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          asset_type: string;
          logo_url?: string | null;
          name: string;
          sector?: string | null;
          sub_type?: string | null;
          subsector?: string | null;
          ticker: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          asset_type?: string;
          logo_url?: string | null;
          name?: string;
          sector?: string | null;
          sub_type?: string | null;
          subsector?: string | null;
          ticker?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      city_buildings: {
        Row: {
          building_type: string;
          created_at: string;
          current_level: number;
          grid_x: number;
          grid_y: number;
          id: string;
          linked_position_ids: string[];
          position_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          building_type: string;
          created_at?: string;
          current_level?: number;
          grid_x: number;
          grid_y: number;
          id?: string;
          linked_position_ids?: string[];
          position_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          building_type?: string;
          created_at?: string;
          current_level?: number;
          grid_x?: number;
          grid_y?: number;
          id?: string;
          linked_position_ids?: string[];
          position_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "city_buildings_position_id_fkey";
            columns: ["position_id"];
            isOneToOne: true;
            referencedRelation: "positions";
            referencedColumns: ["id"];
          },
        ];
      };
      city_likes: {
        Row: {
          from_user: string;
          liked_on: string;
          to_user: string;
        };
        Insert: {
          from_user: string;
          liked_on?: string;
          to_user: string;
        };
        Update: {
          from_user?: string;
          liked_on?: string;
          to_user?: string;
        };
        Relationships: [];
      };
      contributions: {
        Row: {
          amount: number;
          contributed_on: string;
          created_at: string;
          id: string;
          position_id: string;
          user_id: string;
        };
        Insert: {
          amount: number;
          contributed_on?: string;
          created_at?: string;
          id?: string;
          position_id: string;
          user_id?: string;
        };
        Update: {
          amount?: number;
          contributed_on?: string;
          created_at?: string;
          id?: string;
          position_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contributions_position_id_fkey";
            columns: ["position_id"];
            isOneToOne: false;
            referencedRelation: "positions";
            referencedColumns: ["id"];
          },
        ];
      };
      dividends: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          kind: string;
          position_id: string;
          received_on: string;
          user_id: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          kind?: string;
          position_id: string;
          received_on?: string;
          user_id?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          kind?: string;
          position_id?: string;
          received_on?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "dividends_position_id_fkey";
            columns: ["position_id"];
            isOneToOne: false;
            referencedRelation: "positions";
            referencedColumns: ["id"];
          },
        ];
      };
      friendships: {
        Row: {
          created_at: string;
          user_a: string;
          user_b: string;
        };
        Insert: {
          created_at?: string;
          user_a: string;
          user_b: string;
        };
        Update: {
          created_at?: string;
          user_a?: string;
          user_b?: string;
        };
        Relationships: [];
      };
      lesson_completions: {
        Row: {
          completed_at: string;
          lesson_slug: string;
          score: number;
          user_id: string;
        };
        Insert: {
          completed_at?: string;
          lesson_slug: string;
          score: number;
          user_id: string;
        };
        Update: {
          completed_at?: string;
          lesson_slug?: string;
          score?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      mentor_cache: {
        Row: {
          answer: string;
          created_at: string;
          key: string;
          model: string | null;
        };
        Insert: {
          answer: string;
          created_at?: string;
          key: string;
          model?: string | null;
        };
        Update: {
          answer?: string;
          created_at?: string;
          key?: string;
          model?: string | null;
        };
        Relationships: [];
      };
      mentor_messages: {
        Row: {
          cached: boolean;
          content: string;
          created_at: string;
          flagged: boolean;
          id: number;
          mode: string;
          model: string | null;
          role: string;
          user_id: string;
        };
        Insert: {
          cached?: boolean;
          content: string;
          created_at?: string;
          flagged?: boolean;
          id?: never;
          mode?: string;
          model?: string | null;
          role: string;
          user_id: string;
        };
        Update: {
          cached?: boolean;
          content?: string;
          created_at?: string;
          flagged?: boolean;
          id?: never;
          mode?: string;
          model?: string | null;
          role?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      message_reports: {
        Row: {
          created_at: string;
          message_id: number;
          reason: string;
          reporter_id: string;
        };
        Insert: {
          created_at?: string;
          message_id: number;
          reason: string;
          reporter_id: string;
        };
        Update: {
          created_at?: string;
          message_id?: number;
          reason?: string;
          reporter_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "message_reports_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "neighborhood_messages";
            referencedColumns: ["id"];
          },
        ];
      };
      neighborhood_members: {
        Row: {
          joined_at: string;
          neighborhood_id: string;
          user_id: string;
        };
        Insert: {
          joined_at?: string;
          neighborhood_id: string;
          user_id: string;
        };
        Update: {
          joined_at?: string;
          neighborhood_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "neighborhood_members_neighborhood_id_fkey";
            columns: ["neighborhood_id"];
            isOneToOne: false;
            referencedRelation: "neighborhoods";
            referencedColumns: ["id"];
          },
        ];
      };
      neighborhood_messages: {
        Row: {
          body: string;
          created_at: string;
          hidden: boolean;
          id: number;
          neighborhood_id: string;
          user_id: string;
        };
        Insert: {
          body: string;
          created_at?: string;
          hidden?: boolean;
          id?: never;
          neighborhood_id: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          hidden?: boolean;
          id?: never;
          neighborhood_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "neighborhood_messages_neighborhood_id_fkey";
            columns: ["neighborhood_id"];
            isOneToOne: false;
            referencedRelation: "neighborhoods";
            referencedColumns: ["id"];
          },
        ];
      };
      neighborhoods: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          invite_code: string;
          name: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          invite_code?: string;
          name: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          invite_code?: string;
          name?: string;
        };
        Relationships: [];
      };
      positions: {
        Row: {
          average_price: number | null;
          created_at: string;
          fixed_value: number | null;
          id: string;
          kind: string;
          label: string | null;
          quantity: number | null;
          source: string;
          ticker: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          average_price?: number | null;
          created_at?: string;
          fixed_value?: number | null;
          id?: string;
          kind: string;
          label?: string | null;
          quantity?: number | null;
          source?: string;
          ticker?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          average_price?: number | null;
          created_at?: string;
          fixed_value?: number | null;
          id?: string;
          kind?: string;
          label?: string | null;
          quantity?: number | null;
          source?: string;
          ticker?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "positions_ticker_fkey";
            columns: ["ticker"];
            isOneToOne: false;
            referencedRelation: "assets";
            referencedColumns: ["ticker"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar: Json;
          created_at: string;
          friend_code: string;
          id: string;
          level: number;
          main_career_id: string | null;
          onboarding_completed_at: string | null;
          privacy_show_values: boolean;
          secondary_careers: string[];
          terms_accepted_at: string | null;
          updated_at: string;
          username: string | null;
          wealth_band: string | null;
          xp: number;
        };
        Insert: {
          avatar?: Json;
          created_at?: string;
          friend_code?: string;
          id: string;
          level?: number;
          main_career_id?: string | null;
          onboarding_completed_at?: string | null;
          privacy_show_values?: boolean;
          secondary_careers?: string[];
          terms_accepted_at?: string | null;
          updated_at?: string;
          username?: string | null;
          wealth_band?: string | null;
          xp?: number;
        };
        Update: {
          avatar?: Json;
          created_at?: string;
          friend_code?: string;
          id?: string;
          level?: number;
          main_career_id?: string | null;
          onboarding_completed_at?: string | null;
          privacy_show_values?: boolean;
          secondary_careers?: string[];
          terms_accepted_at?: string | null;
          updated_at?: string;
          username?: string | null;
          wealth_band?: string | null;
          xp?: number;
        };
        Relationships: [];
      };
      public_profiles: {
        Row: {
          achievements: Json;
          avatar: Json;
          city: Json;
          current_streak: number;
          lessons_done: number;
          level: number;
          longest_streak: number;
          main_career_id: string | null;
          season: string | null;
          season_xp_start: number;
          sectors: string[];
          updated_at: string;
          user_id: string;
          username: string | null;
          xp: number;
        };
        Insert: {
          achievements?: Json;
          avatar?: Json;
          city?: Json;
          current_streak?: number;
          lessons_done?: number;
          level?: number;
          longest_streak?: number;
          main_career_id?: string | null;
          season?: string | null;
          season_xp_start?: number;
          sectors?: string[];
          updated_at?: string;
          user_id: string;
          username?: string | null;
          xp?: number;
        };
        Update: {
          achievements?: Json;
          avatar?: Json;
          city?: Json;
          current_streak?: number;
          lessons_done?: number;
          level?: number;
          longest_streak?: number;
          main_career_id?: string | null;
          season?: string | null;
          season_xp_start?: number;
          sectors?: string[];
          updated_at?: string;
          user_id?: string;
          username?: string | null;
          xp?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      asset_latest_prices: {
        Row: {
          change_pct: number | null;
          close: number | null;
          price_date: string | null;
          ticker: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "asset_prices_ticker_fkey";
            columns: ["ticker"];
            isOneToOne: false;
            referencedRelation: "assets";
            referencedColumns: ["ticker"];
          },
        ];
      };
    };
    Functions: {
      add_friend: { Args: { code: string }; Returns: string };
      can_report: { Args: { message: number }; Returns: boolean };
      create_neighborhood: { Args: { hood_name: string }; Returns: string };
      delete_my_account: { Args: never; Returns: undefined };
      is_my_friend: { Args: { other: string }; Returns: boolean };
      is_my_neighbor: { Args: { other: string }; Returns: boolean };
      join_neighborhood: { Args: { code: string }; Returns: string };
      leave_neighborhood: { Args: never; Returns: undefined };
      moderation_problem: { Args: { body: string }; Returns: string };
      my_neighborhood: { Args: never; Returns: string };
      neighborhood_challenges: {
        Args: never;
        Returns: {
          contributions: number;
          done: boolean;
          goal: number;
          month: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
