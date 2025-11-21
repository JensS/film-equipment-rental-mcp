/**
 * API Client for Film Equipment Rental WordPress Plugin
 * Handles all HTTP requests to the WordPress REST API
 */

export interface EquipmentItem {
  id?: number;
  name: string;
  brand?: string;
  serial_number?: string;
  description?: string;
  short_description?: string;
  category?: string;
  daily_rate?: number;
  purchase_price?: number;
  purchase_date?: string;
  current_value?: number;
  status?: string;
  images?: string[];
}

export interface Client {
  id?: number;
  name: string;
  total_rentals?: number;
  total_earned?: number;
  last_rental_date?: string;
}

export interface RentalEquipment {
  equipment_id: number;
  earnings: number;
}

export interface Rental {
  id?: number;
  client_id?: number | null;
  rental_date: string;
  rental_days: number;
  notes?: string;
  equipment: RentalEquipment[];
}

export class FilmEquipmentAPIClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string, apiKey: string) {
    // Remove trailing slash from baseUrl
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'X-API-Key': this.apiKey,
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: `HTTP ${response.status}: ${response.statusText}`,
      }));
      throw new Error(error.message || `Request failed: ${response.statusText}`);
    }

    return response.json();
  }

  // Equipment endpoints
  async getEquipment(params?: { category?: string; status?: string }): Promise<EquipmentItem[]> {
    const queryParams = new URLSearchParams();
    if (params?.category) queryParams.set('category', params.category);
    if (params?.status) queryParams.set('status', params.status);

    const query = queryParams.toString();
    return this.request<EquipmentItem[]>(`/equipment${query ? `?${query}` : ''}`);
  }

  async getEquipmentById(id: number): Promise<EquipmentItem> {
    return this.request<EquipmentItem>(`/equipment/${id}`);
  }

  async createEquipment(data: EquipmentItem): Promise<{ id: number; message: string }> {
    return this.request(`/equipment`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEquipment(id: number, data: Partial<EquipmentItem>): Promise<{ id: number; message: string }> {
    return this.request(`/equipment/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteEquipment(id: number): Promise<{ message: string }> {
    return this.request(`/equipment/${id}`, {
      method: 'DELETE',
    });
  }

  // Client endpoints
  async getClients(): Promise<Client[]> {
    return this.request<Client[]>('/clients');
  }

  async getClientById(id: number): Promise<Client> {
    return this.request<Client>(`/clients/${id}`);
  }

  async createClient(data: { name: string }): Promise<{ id: number; message: string }> {
    return this.request('/clients', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateClient(id: number, data: { name: string }): Promise<{ id: number; message: string }> {
    return this.request(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteClient(id: number): Promise<{ message: string }> {
    return this.request(`/clients/${id}`, {
      method: 'DELETE',
    });
  }

  // Rental endpoints
  async getRentals(params?: { limit?: number; offset?: number }): Promise<Rental[]> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.set('limit', params.limit.toString());
    if (params?.offset) queryParams.set('offset', params.offset.toString());

    const query = queryParams.toString();
    return this.request<Rental[]>(`/rentals${query ? `?${query}` : ''}`);
  }

  async getRentalById(id: number): Promise<Rental> {
    return this.request<Rental>(`/rentals/${id}`);
  }

  async createRental(data: Rental): Promise<{ id: number; message: string }> {
    return this.request('/rentals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateRental(id: number, data: Partial<Rental>): Promise<{ id: number; message: string }> {
    return this.request(`/rentals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteRental(id: number): Promise<{ message: string }> {
    return this.request(`/rentals/${id}`, {
      method: 'DELETE',
    });
  }

  // Statistics endpoint
  async getStatistics(year?: number | 'all'): Promise<any> {
    const queryParams = new URLSearchParams();
    if (year) queryParams.set('year', year.toString());

    const query = queryParams.toString();
    return this.request(`/statistics${query ? `?${query}` : ''}`);
  }
}
