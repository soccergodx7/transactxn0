export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      account_statements: {
        Row: {
          account_id: string
          closing_balance: number
          created_at: string
          id: string
          opening_balance: number
          statement_period_end: string
          statement_period_start: string
          total_deposits: number
          total_withdrawals: number
          transaction_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id: string
          closing_balance?: number
          created_at?: string
          id?: string
          opening_balance?: number
          statement_period_end: string
          statement_period_start: string
          total_deposits?: number
          total_withdrawals?: number
          transaction_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          closing_balance?: number
          created_at?: string
          id?: string
          opening_balance?: number
          statement_period_end?: string
          statement_period_start?: string
          total_deposits?: number
          total_withdrawals?: number
          transaction_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_statements_account"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_statements_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      account_transfer_limits: {
        Row: {
          account_id: string
          created_at: string
          created_by: string | null
          custom_message: string | null
          id: string
          transfer_limit: number
          updated_at: string
        }
        Insert: {
          account_id: string
          created_at?: string
          created_by?: string | null
          custom_message?: string | null
          id?: string
          transfer_limit: number
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          created_by?: string | null
          custom_message?: string | null
          id?: string
          transfer_limit?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_transfer_limits_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          account_number: string
          account_type: string | null
          balance: number | null
          created_at: string | null
          hidden: boolean
          id: string
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          account_number: string
          account_type?: string | null
          balance?: number | null
          created_at?: string | null
          hidden?: boolean
          id?: string
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          account_number?: string
          account_type?: string | null
          balance?: number | null
          created_at?: string | null
          hidden?: boolean
          id?: string
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          new_values: Json | null
          old_values: Json | null
          performed_by: string | null
          table_name: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by?: string | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          performed_by?: string | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      bill_payments: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          from_account_id: string
          id: string
          payee_id: string
          payment_date: string | null
          reference_number: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          from_account_id: string
          id?: string
          payee_id: string
          payment_date?: string | null
          reference_number?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          from_account_id?: string
          id?: string
          payee_id?: string
          payment_date?: string | null
          reference_number?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_payments_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_payments_payee_id_fkey"
            columns: ["payee_id"]
            isOneToOne: false
            referencedRelation: "payees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      check_deposits: {
        Row: {
          account_id: string
          admin_notes: string | null
          amount: number
          back_image_url: string | null
          created_at: string
          front_image_url: string | null
          id: string
          processed_at: string | null
          processed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id: string
          admin_notes?: string | null
          amount: number
          back_image_url?: string | null
          created_at?: string
          front_image_url?: string | null
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          admin_notes?: string | null
          amount?: number
          back_image_url?: string | null
          created_at?: string
          front_image_url?: string | null
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_check_deposits_account"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_check_deposits_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      crypto_deposit_config: {
        Row: {
          created_at: string
          crypto_type: string
          id: string
          is_active: boolean
          qr_code_url: string | null
          updated_at: string
          wallet_address: string
        }
        Insert: {
          created_at?: string
          crypto_type: string
          id?: string
          is_active?: boolean
          qr_code_url?: string | null
          updated_at?: string
          wallet_address: string
        }
        Update: {
          created_at?: string
          crypto_type?: string
          id?: string
          is_active?: boolean
          qr_code_url?: string | null
          updated_at?: string
          wallet_address?: string
        }
        Relationships: []
      }
      crypto_deposits: {
        Row: {
          account_id: string
          admin_notes: string | null
          amount: number
          created_at: string
          crypto_type: string
          id: string
          processed_at: string | null
          processed_by: string | null
          status: string
          transaction_hash: string | null
          updated_at: string
          user_id: string
          wallet_address_used: string
        }
        Insert: {
          account_id: string
          admin_notes?: string | null
          amount: number
          created_at?: string
          crypto_type: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          transaction_hash?: string | null
          updated_at?: string
          user_id: string
          wallet_address_used: string
        }
        Update: {
          account_id?: string
          admin_notes?: string | null
          amount?: number
          created_at?: string
          crypto_type?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          transaction_hash?: string | null
          updated_at?: string
          user_id?: string
          wallet_address_used?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_crypto_deposits_account"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_crypto_deposits_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          html_template: string
          id: string
          is_active: boolean | null
          subject_template: string
          template_name: string
          template_variables: Json | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          html_template: string
          id?: string
          is_active?: boolean | null
          subject_template: string
          template_name: string
          template_variables?: Json | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          html_template?: string
          id?: string
          is_active?: boolean | null
          subject_template?: string
          template_name?: string
          template_variables?: Json | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_templates_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      foreign_remittances: {
        Row: {
          admin_notes: string | null
          amount: number
          approved_at: string | null
          approved_by: string | null
          bank_address: string
          bank_name: string
          correspondent_bank: string | null
          created_at: string
          from_account_id: string
          iban: string | null
          id: string
          priority: string
          purpose_of_transfer: string
          recipient_account_number: string
          recipient_address: string
          recipient_name: string
          reference_number: string | null
          status: string
          swift_code: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          bank_address: string
          bank_name: string
          correspondent_bank?: string | null
          created_at?: string
          from_account_id: string
          iban?: string | null
          id?: string
          priority?: string
          purpose_of_transfer: string
          recipient_account_number?: string
          recipient_address: string
          recipient_name: string
          reference_number?: string | null
          status?: string
          swift_code: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          bank_address?: string
          bank_name?: string
          correspondent_bank?: string | null
          created_at?: string
          from_account_id?: string
          iban?: string | null
          id?: string
          priority?: string
          purpose_of_transfer?: string
          recipient_account_number?: string
          recipient_address?: string
          recipient_name?: string
          reference_number?: string | null
          status?: string
          swift_code?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_foreign_remittances_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_documents: {
        Row: {
          admin_notes: string | null
          document_type: string | null
          document_url: string | null
          id: string
          reviewed_at: string | null
          uploaded_at: string | null
          user_id: string | null
          verification_status: string | null
        }
        Insert: {
          admin_notes?: string | null
          document_type?: string | null
          document_url?: string | null
          id?: string
          reviewed_at?: string | null
          uploaded_at?: string | null
          user_id?: string | null
          verification_status?: string | null
        }
        Update: {
          admin_notes?: string | null
          document_type?: string | null
          document_url?: string | null
          id?: string
          reviewed_at?: string | null
          uploaded_at?: string | null
          user_id?: string | null
          verification_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kyc_documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_applications: {
        Row: {
          admin_notes: string | null
          created_at: string
          disbursement_account_id: string | null
          employment_status: string | null
          id: string
          loan_purpose: string | null
          loan_term_months: number | null
          loan_type: string
          monthly_income: number | null
          requested_amount: number
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          disbursement_account_id?: string | null
          employment_status?: string | null
          id?: string
          loan_purpose?: string | null
          loan_term_months?: number | null
          loan_type?: string
          monthly_income?: number | null
          requested_amount: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          disbursement_account_id?: string | null
          employment_status?: string | null
          id?: string
          loan_purpose?: string | null
          loan_term_months?: number | null
          loan_type?: string
          monthly_income?: number | null
          requested_amount?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_applications_disbursement_account_id_fkey"
            columns: ["disbursement_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_applications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_payments: {
        Row: {
          created_at: string
          due_date: string | null
          id: string
          interest_amount: number
          loan_id: string
          payment_amount: number
          payment_date: string
          payment_method: string | null
          principal_amount: number
          reference_number: string | null
          remaining_balance: number
          status: string
        }
        Insert: {
          created_at?: string
          due_date?: string | null
          id?: string
          interest_amount: number
          loan_id: string
          payment_amount: number
          payment_date?: string
          payment_method?: string | null
          principal_amount: number
          reference_number?: string | null
          remaining_balance: number
          status?: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          id?: string
          interest_amount?: number
          loan_id?: string
          payment_amount?: number
          payment_date?: string
          payment_method?: string | null
          principal_amount?: number
          reference_number?: string | null
          remaining_balance?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_payments_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["id"]
          },
        ]
      }
      loans: {
        Row: {
          application_id: string | null
          created_at: string
          disbursement_date: string | null
          id: string
          interest_rate: number
          loan_type: string
          maturity_date: string | null
          monthly_payment: number
          principal_amount: number
          remaining_balance: number
          status: string
          term_months: number
          updated_at: string
          user_id: string
        }
        Insert: {
          application_id?: string | null
          created_at?: string
          disbursement_date?: string | null
          id?: string
          interest_rate: number
          loan_type: string
          maturity_date?: string | null
          monthly_payment: number
          principal_amount: number
          remaining_balance: number
          status?: string
          term_months: number
          updated_at?: string
          user_id: string
        }
        Update: {
          application_id?: string | null
          created_at?: string
          disbursement_date?: string | null
          id?: string
          interest_rate?: number
          loan_type?: string
          maturity_date?: string | null
          monthly_payment?: number
          principal_amount?: number
          remaining_balance?: number
          status?: string
          term_months?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loans_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "loan_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      next_of_kin: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone_number: string | null
          relationship: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          phone_number?: string | null
          relationship?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone_number?: string | null
          relationship?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_next_of_kin_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read_status: boolean
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read_status?: boolean
          title: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read_status?: boolean
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payees: {
        Row: {
          account_number: string
          bank_name: string | null
          created_at: string
          id: string
          payee_name: string
          payee_type: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          account_number: string
          bank_name?: string | null
          created_at?: string
          id?: string
          payee_name: string
          payee_type?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_number?: string
          bank_name?: string | null
          created_at?: string
          id?: string
          payee_name?: string
          payee_type?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_locked: boolean | null
          address: string | null
          apt_suite: string | null
          avatar_url: string | null
          city: string | null
          country: string | null
          created_at: string | null
          currency: string | null
          date_of_birth: string | null
          email: string
          full_name: string
          id: string
          loan_applications_allowed: boolean | null
          middle_name: string | null
          phone: string | null
          role: string | null
          state_region: string | null
          street_address: string | null
          transfer_code_1_enabled: boolean | null
          transfer_code_1_name: string | null
          transfer_code_1_value: string | null
          transfer_code_2_enabled: boolean | null
          transfer_code_2_name: string | null
          transfer_code_2_value: string | null
          transfer_code_3_enabled: boolean | null
          transfer_code_3_name: string | null
          transfer_code_3_value: string | null
          updated_at: string | null
          zip_code: string | null
        }
        Insert: {
          account_locked?: boolean | null
          address?: string | null
          apt_suite?: string | null
          avatar_url?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          currency?: string | null
          date_of_birth?: string | null
          email: string
          full_name: string
          id: string
          loan_applications_allowed?: boolean | null
          middle_name?: string | null
          phone?: string | null
          role?: string | null
          state_region?: string | null
          street_address?: string | null
          transfer_code_1_enabled?: boolean | null
          transfer_code_1_name?: string | null
          transfer_code_1_value?: string | null
          transfer_code_2_enabled?: boolean | null
          transfer_code_2_name?: string | null
          transfer_code_2_value?: string | null
          transfer_code_3_enabled?: boolean | null
          transfer_code_3_name?: string | null
          transfer_code_3_value?: string | null
          updated_at?: string | null
          zip_code?: string | null
        }
        Update: {
          account_locked?: boolean | null
          address?: string | null
          apt_suite?: string | null
          avatar_url?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          currency?: string | null
          date_of_birth?: string | null
          email?: string
          full_name?: string
          id?: string
          loan_applications_allowed?: boolean | null
          middle_name?: string | null
          phone?: string | null
          role?: string | null
          state_region?: string | null
          street_address?: string | null
          transfer_code_1_enabled?: boolean | null
          transfer_code_1_name?: string | null
          transfer_code_1_value?: string | null
          transfer_code_2_enabled?: boolean | null
          transfer_code_2_name?: string | null
          transfer_code_2_value?: string | null
          transfer_code_3_enabled?: boolean | null
          transfer_code_3_name?: string | null
          transfer_code_3_value?: string | null
          updated_at?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      security_code_attempts: {
        Row: {
          attempt_type: string
          attempted_at: string
          id: string
          ip_address: string | null
          success: boolean
          user_agent: string | null
          user_id: string
        }
        Insert: {
          attempt_type: string
          attempted_at?: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
          user_id: string
        }
        Update: {
          attempt_type?: string
          attempted_at?: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      support_ticket_messages: {
        Row: {
          created_at: string
          id: string
          is_admin_message: boolean
          message: string
          sender_id: string
          ticket_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_admin_message?: boolean
          message: string
          sender_id: string
          ticket_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_admin_message?: boolean
          message?: string
          sender_id?: string
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          admin_response: string | null
          created_at: string | null
          id: string
          message: string
          priority: string | null
          status: string | null
          subject: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          admin_response?: string | null
          created_at?: string | null
          id?: string
          message: string
          priority?: string | null
          status?: string | null
          subject: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          admin_response?: string | null
          created_at?: string | null
          id?: string
          message?: string
          priority?: string | null
          status?: string | null
          subject?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          created_at: string | null
          description: string | null
          id: string
          recipient_account: string | null
          recipient_name: string | null
          reference_number: string | null
          status: string | null
          transaction_type: string | null
          updated_at: string | null
        }
        Insert: {
          account_id?: string | null
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          recipient_account?: string | null
          recipient_name?: string | null
          reference_number?: string | null
          status?: string | null
          transaction_type?: string | null
          updated_at?: string | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          recipient_account?: string | null
          recipient_name?: string | null
          reference_number?: string | null
          status?: string | null
          transaction_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      transfers: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          from_account_id: string | null
          id: string
          reference_number: string | null
          status: string | null
          to_account_id: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          from_account_id?: string | null
          id?: string
          reference_number?: string | null
          status?: string | null
          to_account_id?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          from_account_id?: string | null
          id?: string
          reference_number?: string | null
          status?: string | null
          to_account_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transfers_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfers_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_security: {
        Row: {
          account_locked: boolean | null
          created_at: string | null
          id: string
          last_login: string | null
          login_attempts: number | null
          otp_secret: string | null
          security_code_backup_codes: Json | null
          security_code_created_at: string | null
          security_code_enabled: boolean | null
          security_code_hash: string | null
          security_code_updated_at: string | null
          two_factor_enabled: boolean | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          account_locked?: boolean | null
          created_at?: string | null
          id?: string
          last_login?: string | null
          login_attempts?: number | null
          otp_secret?: string | null
          security_code_backup_codes?: Json | null
          security_code_created_at?: string | null
          security_code_enabled?: boolean | null
          security_code_hash?: string | null
          security_code_updated_at?: string | null
          two_factor_enabled?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          account_locked?: boolean | null
          created_at?: string | null
          id?: string
          last_login?: string | null
          login_attempts?: number | null
          otp_secret?: string | null
          security_code_backup_codes?: Json | null
          security_code_created_at?: string | null
          security_code_enabled?: boolean | null
          security_code_hash?: string | null
          security_code_updated_at?: string | null
          two_factor_enabled?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_security_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      website_settings: {
        Row: {
          bank_address: string
          bank_name: string
          bank_phone: string
          contact_email: string
          created_at: string
          email_alerts_enabled: boolean
          favicon_url: string | null
          id: string
          logo_url: string | null
          updated_at: string
        }
        Insert: {
          bank_address?: string
          bank_name?: string
          bank_phone?: string
          contact_email?: string
          created_at?: string
          email_alerts_enabled?: boolean
          favicon_url?: string | null
          id?: string
          logo_url?: string | null
          updated_at?: string
        }
        Update: {
          bank_address?: string
          bank_name?: string
          bank_phone?: string
          contact_email?: string
          created_at?: string
          email_alerts_enabled?: boolean
          favicon_url?: string | null
          id?: string
          logo_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      admin_stats_view: {
        Row: {
          new_users_today: number | null
          open_tickets: number | null
          pending_kyc: number | null
          pending_loans: number | null
          pending_transfers: number | null
          total_balance: number | null
          total_users: number | null
          transactions_today: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_approve_deposit: {
        Args: {
          p_deposit_type: string
          p_deposit_id: string
          p_status: string
          p_notes?: string
        }
        Returns: Json
      }
      admin_approve_loan_with_disbursement: {
        Args: { p_application_id: string; p_admin_notes?: string }
        Returns: Json
      }
      admin_create_transaction: {
        Args: {
          p_account_id: string
          p_transaction_type: string
          p_amount: number
          p_description: string
          p_transaction_date?: string
        }
        Returns: Json
      }
      admin_delete_loan: {
        Args: { p_loan_id: string }
        Returns: Json
      }
      admin_delete_transaction: {
        Args: { p_transaction_id: string }
        Returns: Json
      }
      admin_update_transaction: {
        Args: {
          p_transaction_id: string
          p_new_amount: number
          p_new_description: string
          p_new_date: string
        }
        Returns: Json
      }
      approve_foreign_remittance: {
        Args: {
          p_remittance_id: string
          p_action: string
          p_admin_notes?: string
        }
        Returns: Json
      }
      check_transfer_limit: {
        Args: { p_account_id: string; p_amount: number }
        Returns: Json
      }
      create_notification: {
        Args: {
          p_user_id: string
          p_title: string
          p_message: string
          p_type?: string
        }
        Returns: string
      }
      delete_user_completely: {
        Args: { user_id_to_delete: string }
        Returns: Json
      }
      generate_account_number: {
        Args: { account_type: string }
        Returns: string
      }
      generate_backup_codes: {
        Args: { p_user_id: string }
        Returns: Json
      }
      generate_custom_statement: {
        Args: { p_account_id: string; p_start_date: string; p_end_date: string }
        Returns: string
      }
      generate_loan_payment_schedule: {
        Args: { p_loan_id: string }
        Returns: undefined
      }
      generate_monthly_statement: {
        Args: { p_account_id: string; p_year: number; p_month: number }
        Returns: string
      }
      get_account_transfer_limit: {
        Args: { p_account_id: string }
        Returns: {
          transfer_limit: number
          custom_message: string
        }[]
      }
      get_active_template: {
        Args: { p_template_name: string }
        Returns: {
          id: string
          template_name: string
          subject_template: string
          html_template: string
          template_variables: Json
        }[]
      }
      get_admin_notification_counts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_admin_users_paginated: {
        Args: { p_offset?: number; p_limit?: number; p_search?: string }
        Returns: Json
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_email_templates: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          template_name: string
          subject_template: string
          html_template: string
          template_variables: Json
          is_active: boolean
          created_at: string
          updated_at: string
        }[]
      }
      get_website_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          bank_name: string
          bank_address: string
          bank_phone: string
          contact_email: string
          logo_url: string
          favicon_url: string
          email_alerts_enabled: boolean
        }[]
      }
      process_bill_payment: {
        Args: {
          p_from_account_id: string
          p_payee_id: string
          p_amount: number
          p_description?: string
        }
        Returns: Json
      }
      process_external_transfer: {
        Args: {
          p_from_account_id: string
          p_recipient_name: string
          p_recipient_account: string
          p_bank_name: string
          p_routing_code: string
          p_amount: number
          p_description?: string
        }
        Returns: Json
      }
      process_internal_transfer: {
        Args: {
          p_from_account_id: string
          p_to_account_id: string
          p_amount: number
          p_description?: string
        }
        Returns: Json
      }
      process_international_transfer: {
        Args: {
          p_from_account_id: string
          p_swift_code: string
          p_bank_name: string
          p_bank_address: string
          p_recipient_name: string
          p_recipient_address: string
          p_recipient_account_number: string
          p_amount: number
          p_purpose_of_transfer: string
          p_priority?: string
          p_iban?: string
          p_correspondent_bank?: string
        }
        Returns: Json
      }
      refresh_admin_stats: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      seed_user_data: {
        Args: { p_user_id: string; p_email: string }
        Returns: undefined
      }
      set_account_transfer_limit: {
        Args: {
          p_account_id: string
          p_transfer_limit: number
          p_custom_message?: string
        }
        Returns: Json
      }
      toggle_security_code: {
        Args: { p_user_id: string; p_enabled: boolean }
        Returns: Json
      }
      update_email_template: {
        Args: {
          p_template_name: string
          p_subject_template: string
          p_html_template: string
          p_template_variables?: Json
          p_is_active?: boolean
        }
        Returns: Json
      }
      update_security_code: {
        Args:
          | { p_user_id: string; p_old_code: string; p_new_code: string }
          | { p_user_id: string; p_security_code: string }
        Returns: Json
      }
      update_website_settings: {
        Args:
          | {
              p_bank_name?: string
              p_bank_address?: string
              p_bank_phone?: string
              p_contact_email?: string
              p_logo_url?: string
              p_favicon_url?: string
            }
          | {
              p_bank_name?: string
              p_bank_address?: string
              p_bank_phone?: string
              p_contact_email?: string
              p_logo_url?: string
              p_favicon_url?: string
              p_email_alerts_enabled?: boolean
            }
        Returns: Json
      }
      validate_user_credentials: {
        Args: { p_email: string; p_password: string }
        Returns: Json
      }
      verify_security_code: {
        Args: {
          p_user_id: string
          p_code: string
          p_ip_address?: string
          p_user_agent?: string
        }
        Returns: Json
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
    Enums: {},
  },
} as const
