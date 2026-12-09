import { Suspense } from "react";
import EditCustomerContent from "./edit-customer-content";

type EditCustomerPageProps = {
  params: Promise<{ id: string }>;
};

export default function EditCustomerPage({ params }: EditCustomerPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <p className="text-sm text-slate-500">Loading edit form...</p>
        </div>
      }
    >
      <ResolvedEditCustomer params={params} />
    </Suspense>
  );
}

async function ResolvedEditCustomer({ params }: EditCustomerPageProps) {
  const { id } = await params;

  return <EditCustomerContent customerId={id} />;
}
