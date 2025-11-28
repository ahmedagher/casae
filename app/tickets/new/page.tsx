import { Suspense } from 'react';
import CreateTicketForm from '@/components/CreateTicketForm';

/**
 * Renders layout on server. Form component handles data fetching client-side.
 */
export default function NewTicketPage(): JSX.Element {
  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          Create New Ticket
        </h1>
        <Suspense fallback={
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="text-center py-8">Loading form...</div>
          </div>
        }>
          <div className="bg-white rounded-lg shadow-md p-6">
            <CreateTicketForm />
          </div>
        </Suspense>
      </main>
    </div>
  );
}

