import React from "react";
import { useNavigate } from "react-router-dom";
import { UserCheck, Home, Building2, ArrowRight } from "lucide-react";

const LEAD_TYPES = [
  {
    type: "buyer" as const,
    title: "Buyer Lead",
    description: "A customer looking to purchase a residential or commercial property.",
    icon: <UserCheck size={32} />,
    color: "bg-blue-50 border-blue-200 hover:border-blue-400",
    iconColor: "text-blue-600",
    bgGradient: "from-blue-50 to-white",
  },
  {
    type: "seller" as const,
    title: "Seller Lead",
    description: "A property owner looking to list or sell their property.",
    icon: <Home size={32} />,
    color: "bg-orange-50 border-orange-200 hover:border-orange-400",
    iconColor: "text-orange-600",
    bgGradient: "from-orange-50 to-white",
  },
  {
    type: "rental" as const,
    title: "Rental Lead",
    description: "A tenant looking for a property on rent or lease.",
    icon: <Building2 size={32} />,
    color: "bg-white border-gray-200 hover:border-blue-400",
    iconColor: "text-blue-600",
    bgGradient: "from-white to-gray-50",
  },
];

export default function AddLeadHome() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Add New Lead</h1>
        <p className="text-gray-500 mt-1">Choose what type of lead you want to create.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {LEAD_TYPES.map((item) => (
          <button
            key={item.type}
            onClick={() => navigate(`/add-lead/${item.type}`)}
            className={`group relative flex flex-col items-center text-center p-8 rounded-xl border-2 transition-all duration-200 bg-gradient-to-br ${item.bgGradient} ${item.color} hover:shadow-lg hover:-translate-y-1`}
          >
            <div className={`p-4 rounded-full bg-white shadow-sm border ${item.color.split(" ").slice(1, 2).join(" ")} ${item.iconColor}`}>
              {item.icon}
            </div>
            <h3 className="mt-5 text-lg font-bold text-gray-900">{item.title}</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">{item.description}</p>
            <div className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-orange-600 opacity-0 group-hover:opacity-100 transition-opacity">
              Get Started
              <ArrowRight size={16} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
