#!/usr/bin/env node

/**
 * MCP Server for Film Equipment Rental WordPress Plugin
 * Provides tools to interact with the Film Equipment Rental API
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import * as dotenv from 'dotenv';
import { FilmEquipmentAPIClient } from './api-client.js';

// Load environment variables
dotenv.config();

const API_BASE_URL = process.env.FER_API_BASE_URL;
const API_KEY = process.env.FER_API_KEY;

if (!API_BASE_URL || !API_KEY) {
  console.error('Error: FER_API_BASE_URL and FER_API_KEY must be set in environment variables or .env file');
  process.exit(1);
}

// Initialize API client
const apiClient = new FilmEquipmentAPIClient(API_BASE_URL, API_KEY);

// Define all available tools
const TOOLS: Tool[] = [
  // Equipment tools
  {
    name: 'list_equipment',
    description: 'List all equipment items with optional filtering by category or status',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Filter by category (e.g., cameras, lenses, audio)',
        },
        status: {
          type: 'string',
          description: 'Filter by status',
        },
      },
    },
  },
  {
    name: 'get_equipment',
    description: 'Get detailed information about a specific equipment item including rental history',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'Equipment ID',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'create_equipment',
    description: 'Create a new equipment item',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Equipment name' },
        brand: { type: 'string', description: 'Equipment brand' },
        serial_number: { type: 'string', description: 'Serial number' },
        description: { type: 'string', description: 'Full description' },
        short_description: { type: 'string', description: 'Short description' },
        category: { type: 'string', description: 'Category slug (e.g., cameras, lenses)' },
        daily_rate: { type: 'number', description: 'Daily rental rate' },
        purchase_price: { type: 'number', description: 'Purchase price' },
        purchase_date: { type: 'string', description: 'Purchase date (YYYY-MM-DD)' },
        current_value: { type: 'number', description: 'Current estimated value' },
        status: { type: 'string', description: 'Status (default: active)' },
        images: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of image URLs',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'update_equipment',
    description: 'Update an existing equipment item (only provided fields will be updated)',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Equipment ID' },
        name: { type: 'string', description: 'Equipment name' },
        brand: { type: 'string', description: 'Equipment brand' },
        serial_number: { type: 'string', description: 'Serial number' },
        description: { type: 'string', description: 'Full description' },
        short_description: { type: 'string', description: 'Short description' },
        category: { type: 'string', description: 'Category slug' },
        daily_rate: { type: 'number', description: 'Daily rental rate' },
        purchase_price: { type: 'number', description: 'Purchase price' },
        purchase_date: { type: 'string', description: 'Purchase date (YYYY-MM-DD)' },
        current_value: { type: 'number', description: 'Current estimated value' },
        status: { type: 'string', description: 'Status' },
        images: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of image URLs',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'delete_equipment',
    description: 'Delete an equipment item and its associated images',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Equipment ID' },
      },
      required: ['id'],
    },
  },

  // Client tools
  {
    name: 'list_clients',
    description: 'List all clients with their rental statistics',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_client',
    description: 'Get detailed information about a specific client including rental history',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Client ID' },
      },
      required: ['id'],
    },
  },
  {
    name: 'create_client',
    description: 'Create a new client',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Client name' },
      },
      required: ['name'],
    },
  },
  {
    name: 'update_client',
    description: 'Update an existing client',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Client ID' },
        name: { type: 'string', description: 'Client name' },
      },
      required: ['id', 'name'],
    },
  },
  {
    name: 'delete_client',
    description: 'Delete a client',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Client ID' },
      },
      required: ['id'],
    },
  },

  // Rental tools
  {
    name: 'list_rentals',
    description: 'List all rental sessions with pagination',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Number of rentals to return (default: 50)',
        },
        offset: {
          type: 'number',
          description: 'Offset for pagination (default: 0)',
        },
      },
    },
  },
  {
    name: 'get_rental',
    description: 'Get detailed information about a specific rental session',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Rental session ID' },
      },
      required: ['id'],
    },
  },
  {
    name: 'create_rental',
    description: 'Create a new rental session with equipment',
    inputSchema: {
      type: 'object',
      properties: {
        client_id: {
          type: 'number',
          description: 'Client ID (optional, can be null)',
        },
        rental_date: {
          type: 'string',
          description: 'Rental date (YYYY-MM-DD)',
        },
        rental_days: {
          type: 'number',
          description: 'Number of rental days (minimum 1)',
        },
        notes: {
          type: 'string',
          description: 'Project name or notes',
        },
        equipment: {
          type: 'array',
          description: 'Array of equipment items with earnings',
          items: {
            type: 'object',
            properties: {
              equipment_id: { type: 'number', description: 'Equipment ID' },
              earnings: { type: 'number', description: 'Earnings for this equipment' },
            },
            required: ['equipment_id', 'earnings'],
          },
        },
      },
      required: ['rental_date', 'rental_days', 'equipment'],
    },
  },
  {
    name: 'update_rental',
    description: 'Update an existing rental session',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Rental session ID' },
        client_id: { type: 'number', description: 'Client ID' },
        rental_date: { type: 'string', description: 'Rental date (YYYY-MM-DD)' },
        rental_days: { type: 'number', description: 'Number of rental days' },
        notes: { type: 'string', description: 'Project name or notes' },
        equipment: {
          type: 'array',
          description: 'Array of equipment items with earnings',
          items: {
            type: 'object',
            properties: {
              equipment_id: { type: 'number', description: 'Equipment ID' },
              earnings: { type: 'number', description: 'Earnings for this equipment' },
            },
            required: ['equipment_id', 'earnings'],
          },
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'delete_rental',
    description: 'Delete a rental session and its associated equipment earnings',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Rental session ID' },
      },
      required: ['id'],
    },
  },

  // Statistics tool
  {
    name: 'get_statistics',
    description: 'Get rental statistics including revenue, ROI, top clients, and monthly trends',
    inputSchema: {
      type: 'object',
      properties: {
        year: {
          type: ['number', 'string'],
          description: 'Year (e.g., 2024) or "all" for all-time statistics',
        },
      },
    },
  },
];

// Create MCP server
const server = new Server(
  {
    name: 'film-equipment-rental',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      // Equipment tools
      case 'list_equipment':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.getEquipment(args as any), null, 2),
            },
          ],
        };

      case 'get_equipment':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.getEquipmentById(args.id as number), null, 2),
            },
          ],
        };

      case 'create_equipment':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.createEquipment(args as any), null, 2),
            },
          ],
        };

      case 'update_equipment': {
        const { id, ...data } = args as any;
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.updateEquipment(id, data), null, 2),
            },
          ],
        };
      }

      case 'delete_equipment':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.deleteEquipment(args.id as number), null, 2),
            },
          ],
        };

      // Client tools
      case 'list_clients':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.getClients(), null, 2),
            },
          ],
        };

      case 'get_client':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.getClientById(args.id as number), null, 2),
            },
          ],
        };

      case 'create_client':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.createClient(args as any), null, 2),
            },
          ],
        };

      case 'update_client': {
        const { id, name } = args as any;
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.updateClient(id, { name }), null, 2),
            },
          ],
        };
      }

      case 'delete_client':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.deleteClient(args.id as number), null, 2),
            },
          ],
        };

      // Rental tools
      case 'list_rentals':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.getRentals(args as any), null, 2),
            },
          ],
        };

      case 'get_rental':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.getRentalById(args.id as number), null, 2),
            },
          ],
        };

      case 'create_rental':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.createRental(args as any), null, 2),
            },
          ],
        };

      case 'update_rental': {
        const { id, ...data } = args as any;
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.updateRental(id, data), null, 2),
            },
          ],
        };
      }

      case 'delete_rental':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.deleteRental(args.id as number), null, 2),
            },
          ],
        };

      // Statistics tool
      case 'get_statistics': {
        const year = args?.year === 'all' ? 'all' : args?.year ? Number(args.year) : undefined;
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await apiClient.getStatistics(year), null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Film Equipment Rental MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
