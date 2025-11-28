'use client';

import { useState, useMemo, ChangeEvent } from 'react';
import AIComposer from '@/components/AIComposer';
import TicketActions from '@/components/TicketActions';
import type { TicketDetail, TicketStatus, TicketCriticalLevel, SafeContext, TicketMessage } from '@/types/tickets';

/**
 * Props for the TicketDetailClient component.
 */
interface TicketDetailClientProps {
  ticket: TicketDetail;
  safeContext: SafeContext;
}

/**
 * Type for ticket status history entries.
 */
interface StatusHistoryEntry {
  id: string;
  status: TicketStatus;
  createdAt: string;
}

/**
 * Type for ticket log entry.
 */
type TicketLogType = 'status' | 'criticalLevel';
interface TicketLogEntry {
  id: string;
  logType: TicketLogType;
  oldValue: string | null;
  newValue: string;
  createdAt: string;
}

/**
 * Type for messages related to the ticket.
 */
interface TicketMessageEntry {
  id: string;
  subject: string;
  body: string;
  sentAt: string;
}

/**
 * Helper function to get status badge color classes.
 * @param status - The status of the ticket.
 * @returns TailwindCSS class string for status color.
 */
function getStatusColor(status: string): string {
  switch (status) {
    case 'open':
      return 'bg-red-100 text-red-800';
    case 'in_progress':
      return 'bg-yellow-100 text-yellow-800';
    case 'resolved':
      return 'bg-green-100 text-green-800';
    case 're-opened':
      return 'bg-orange-100 text-orange-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

/**
 * Helper function to get critical level badge color classes.
 * @param level - The critical level of the ticket.
 * @returns TailwindCSS class string for critical level color.
 */
function getCriticalLevelColor(level: string): string {
  switch (level) {
    case 'low':
      return 'bg-yellow-100 text-yellow-800';
    case 'medium':
      return 'bg-orange-100 text-orange-800';
    case 'high':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

/**
 * Client component for ticket detail page interactivity.
 * Handles status updates, critical level changes, AI composer, and log history toggle.
 */
export default function TicketDetailClient({ ticket: initialTicket, safeContext }: TicketDetailClientProps): JSX.Element {
  // Local state for ticket and UI controls
  const [ticket, setTicket] = useState<TicketDetail>(initialTicket);
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [updatingCriticalLevel, setUpdatingCriticalLevel] = useState<boolean>(false);
  const [showLogHistory, setShowLogHistory] = useState<boolean>(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  /**
   * Memoized reversed log history for log display.
   */
  const reversedLogs: TicketLogEntry[] = useMemo(
    () => ticket.ticketLogs ? [...ticket.ticketLogs].reverse() : [],
    [ticket.ticketLogs]
  );

  /**
   * Transform API response to TicketDetail type.
   * Converts any Date objects to ISO strings.
   * This ensures the state always contains plain serializable objects.
   * @param data - The API response payload for a ticket
   * @returns TicketDetail object
   */
  const transformTicketResponse = (data: any): TicketDetail => {
    return {
      id: data.id,
      title: data.title,
      description: data.description,
      status: data.status as TicketStatus,
      criticalLevel: data.criticalLevel as TicketCriticalLevel,
      createdAt: typeof data.createdAt === 'string' ? data.createdAt : data.createdAt.toISOString(),
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : data.updatedAt.toISOString(),
      unit: {
        id: data.unit.id,
        unitNumber: data.unit.unitNumber,
        property: data.unit.property ? {
          id: data.unit.property.id,
          name: data.unit.property.name,
        } : undefined,
      },
      tenant: {
        id: data.tenant.id,
        name: data.tenant.name,
        email: data.tenant.email,
      },
      statusHistory: data.statusHistory.map((sh: any): StatusHistoryEntry => ({
        id: sh.id,
        status: sh.status,
        createdAt: typeof sh.createdAt === 'string' ? sh.createdAt : sh.createdAt.toISOString(),
      })),
      ticketLogs: data.ticketLogs.map((log: any): TicketLogEntry => ({
        id: log.id,
        logType: log.logType as TicketLogType,
        oldValue: log.oldValue,
        newValue: log.newValue,
        createdAt: typeof log.createdAt === 'string' ? log.createdAt : log.createdAt.toISOString(),
      })),
      messages: data.messages.map((msg: any): TicketMessageEntry => ({
        id: msg.id,
        subject: msg.subject,
        body: msg.body,
        sentAt: typeof msg.sentAt === 'string' ? msg.sentAt : msg.sentAt.toISOString(),
      })),
    };
  };

  /**
   * Handler for updating the ticket status.
   * Sends PATCH request to API and updates local state.
   * @param newStatus - The new status to set
   */
  const handleStatusChange = async (newStatus: TicketStatus): Promise<void> => {
    if (ticket.status === newStatus) return;

    try {
      setUpdatingStatus(true);
      setUpdateError(null);

      const response: Response = await fetch(`/api/tickets/${ticket.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      const apiResponse: any = await response.json();
      const updatedTicket: TicketDetail = transformTicketResponse(apiResponse);
      setTicket(updatedTicket);
    } catch (err: unknown) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  /**
   * Handler for updating the ticket critical level.
   * Sends PATCH request to API and updates local state.
   * @param newLevel - The new critical level to set
   */
  const handleCriticalLevelChange = async (
    newLevel: TicketCriticalLevel
  ): Promise<void> => {
    if (ticket.criticalLevel === newLevel) return;

    try {
      setUpdatingCriticalLevel(true);
      setUpdateError(null);
      const response: Response = await fetch(`/api/tickets/${ticket.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ criticalLevel: newLevel }),
      });

      if (!response.ok) {
        throw new Error('Failed to update critical level');
      }

      const apiResponse: any = await response.json();
      const updatedTicket: TicketDetail = transformTicketResponse(apiResponse);
      setTicket(updatedTicket);
    } catch (err: unknown) {
      setUpdateError(
        err instanceof Error ? err.message : 'Failed to update critical level'
      );
    } finally {
      setUpdatingCriticalLevel(false);
    }
  };

  /**
   * Handler to update the ticket's message history locally after a message is sent.
   * This avoids a full refetch of the ticket data.
   * @param newMessage - The new message to add to the list.
   */
  const handleMessageSent = (newMessage: TicketMessage): void => {
    setTicket((prev: TicketDetail) => ({
      ...prev,
      messages: [newMessage, ...prev.messages],
    }));
  };

  return (
    <>
      {/* Ticket header */}
      <div className="mb-6 flex items-center gap-4">
        <h1 className="text-3xl font-bold text-gray-900">
          Ticket Details
        </h1>
        <span
          className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
            ticket.status
          )}`}
        >
          {ticket.status.replace('_', ' ')}
        </span>
      </div>

      {/* Show error message for updates (inline) */}
      {updateError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg" role="alert">
          <p className="text-red-800 text-sm">{updateError}</p>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.25fr,1fr] items-start">
        {/* Ticket details and log history */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">
                {ticket.title}
              </h2>
              {(ticket.unit.property?.name || ticket.unit.unitNumber) && (
                <p className="text-sm text-gray-600 mt-2">
                  {ticket.unit.property?.name ? `${ticket.unit.property.name} • ` : ''}
                  Unit {ticket.unit.unitNumber}
                </p>
              )}
            </div>
            <TicketActions
              currentStatus={ticket.status}
              unitId={ticket.unit.id}
              tenantId={ticket.tenant.id}
              onStatusChange={handleStatusChange}
              updatingStatus={updatingStatus}
            />
          </div>
          <p className="text-gray-700 mb-6 whitespace-pre-wrap">
            {ticket.description}
          </p>

          {/* Grid for property/unit/tenant/timestamps/critical level */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t">
            {/* Property name (if available) */}
            {ticket.unit.property?.name && (
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  <p className="text-sm font-medium text-gray-500">Property</p>
                </div>
                <p className="text-gray-900 break-words">{ticket.unit.property.name}</p>
              </div>
            )}
            {/* Unit number */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <p className="text-sm font-medium text-gray-500">Unit</p>
              </div>
              <p className="text-gray-900 break-words">Unit {ticket.unit.unitNumber}</p>
            </div>
            {/* Tenant info */}
            <div className="sm:col-span-1">
              <div className="flex items-center gap-2 mb-1">
                <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <p className="text-sm font-medium text-gray-500">Tenant</p>
              </div>
              <p className="text-gray-900 break-words">{ticket.tenant.name}</p>
              <p className="text-sm text-gray-600 break-all">{ticket.tenant.email}</p>
            </div>
            {/* Created at */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium text-gray-500">Created</p>
              </div>
              <p className="text-gray-900">
                {new Date(ticket.createdAt).toLocaleString()}
              </p>
            </div>
            {/* Last updated */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <p className="text-sm font-medium text-gray-500">Last Updated</p>
              </div>
              <p className="text-gray-900">
                {new Date(ticket.updatedAt).toLocaleString()}
              </p>
            </div>
            {/* Critical level */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-sm font-medium text-gray-500">Critical Level</p>
                <div className={`w-2 h-2 rounded-full ${
                  ticket.criticalLevel === 'high' ? 'bg-red-500' :
                  ticket.criticalLevel === 'medium' ? 'bg-orange-500' :
                  'bg-yellow-500'
                }`}></div>
              </div>
              <select
                value={ticket.criticalLevel}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  handleCriticalLevelChange(e.target.value as TicketCriticalLevel)
                }
                disabled={updatingCriticalLevel}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border-l-4 bg-white text-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  ticket.criticalLevel === 'high' ? 'border-l-red-500 border-t border-r border-b border-gray-300' :
                  ticket.criticalLevel === 'medium' ? 'border-l-orange-500 border-t border-r border-b border-gray-300' :
                  'border-l-yellow-500 border-t border-r border-b border-gray-300'
                }`}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          {/* Log History - Integrated in Details Box */}
          <div className="mt-6 pt-6 border-t">
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => setShowLogHistory(!showLogHistory)}
                className={`flex items-center justify-between w-full text-left px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors ${
                  showLogHistory ? 'border-b border-gray-200' : ''
                }`}
              >
                <p className="text-sm font-medium text-gray-700">
                  Log History
                  {ticket.ticketLogs && ticket.ticketLogs.length > 0 && (
                    <span className="ml-2 text-gray-500">
                      ({ticket.ticketLogs.length})
                    </span>
                  )}
                </p>
                <svg
                  className={`w-5 h-5 text-gray-500 transition-transform ${
                    showLogHistory ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {/* Show log history in reverse-chronological order */}
              {showLogHistory && (
                <div className="bg-white p-4 space-y-3">
                  {reversedLogs.length > 0 ? (
                    reversedLogs.map((log: TicketLogEntry) => (
                      <div
                        key={log.id}
                        className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-b-0"
                      >
                        {log.logType === 'status' ? (
                          <>
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                                log.newValue
                              )}`}
                            >
                              {log.newValue.replace('_', ' ')}
                            </span>
                            <span className="text-sm text-gray-600 flex-1">
                              {log.oldValue ? (
                                <span>
                                  Status changed from <span className="font-medium">{log.oldValue.replace('_', ' ')}</span> to <span className="font-medium">{log.newValue.replace('_', ' ')}</span>
                                </span>
                              ) : (
                                <span>
                                  Status set to <span className="font-medium">{log.newValue.replace('_', ' ')}</span>
                                </span>
                              )}
                              {' • '}
                              <span className="text-gray-500">{new Date(log.createdAt).toLocaleString()}</span>
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-gray-50">
                              <div className={`w-2 h-2 rounded-full ${
                                log.newValue === 'high' ? 'bg-red-500' :
                                log.newValue === 'medium' ? 'bg-orange-500' :
                                'bg-yellow-500'
                              }`}></div>
                              <span className="text-xs font-medium text-gray-700 capitalize">
                                {log.newValue}
                              </span>
                            </div>
                            <span className="text-sm text-gray-600 flex-1">
                              {log.oldValue ? (
                                <span>
                                  Critical level changed from <span className="font-medium capitalize">{log.oldValue}</span> to <span className="font-medium capitalize">{log.newValue}</span>
                                </span>
                              ) : (
                                <span>
                                  Critical level set to <span className="font-medium capitalize">{log.newValue}</span>
                                </span>
                              )}
                              {' • '}
                              <span className="text-gray-500">{new Date(log.createdAt).toLocaleString()}</span>
                            </span>
                          </>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No log entries yet.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* AI Email Composer - Right Side */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg shadow-lg p-6 border-2 border-blue-200">
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              AI Email Composer
            </h2>
            <p className="text-sm text-gray-600">
              Generate a professional email draft to respond to this maintenance request.
              Sensitive information (access codes, phone numbers, salary) is automatically
              excluded from the AI context for privacy compliance.
            </p>
          </div>
          <AIComposer 
            ticketId={ticket.id} 
            ticketTitle={ticket.title} 
            safeContext={safeContext}
            onMessageSent={handleMessageSent} 
          />
          
          {/* Message history of communications for this ticket */}
          <div className="mt-6 pt-6 border-t border-blue-300">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Message History
            </h3>
            {ticket.messages && ticket.messages.length > 0 ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {ticket.messages.map((message: TicketMessageEntry) => (
                  <div
                    key={message.id}
                    className="border border-gray-200 rounded-lg p-4 bg-white"
                  >
                    <div className="mb-2">
                      <h4 className="font-semibold text-gray-900 text-sm">
                        {message.subject}
                      </h4>
                      <span className="text-xs text-gray-500">
                        {new Date(message.sentAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {message.body}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No messages sent yet.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

