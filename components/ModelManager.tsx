import { useState, useEffect } from 'react';
import { Settings, Plus, Trash2, X } from 'lucide-react';
import { ModelConfig, DEFAULT_MODELS } from '@/lib/models';

export function ModelManager({
  customModels,
  setCustomModels,
}: {
  customModels: ModelConfig[];
  setCustomModels: (models: ModelConfig[]) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [newModel, setNewModel] = useState<Partial<ModelConfig>>({
    provider: 'openai-compatible',
  });

  const handleAdd = () => {
    if (!newModel.name || !newModel.id || !newModel.apiKey) return;
    
    const model: ModelConfig = {
      id: newModel.id,
      name: newModel.name,
      provider: newModel.provider as 'gemini' | 'openai-compatible',
      apiKey: newModel.apiKey,
      baseUrl: newModel.baseUrl,
    };

    const updated = [...customModels, model];
    setCustomModels(updated);
    localStorage.setItem('customModels', JSON.stringify(updated));
    setNewModel({ provider: 'openai-compatible' });
  };

  const handleRemove = (index: number) => {
    const updated = customModels.filter((_, i) => i !== index);
    setCustomModels(updated);
    localStorage.setItem('customModels', JSON.stringify(updated));
  };

  return (
    <div className="mb-8">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
      >
        <Settings className="w-4 h-4 mr-2" />
        Manage Models ({DEFAULT_MODELS.length + customModels.length} Active)
      </button>

      {isOpen && (
        <div className="mt-4 p-6 bg-white rounded-2xl shadow-sm border border-neutral-200 text-left">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-neutral-900">Active Models</h3>
            <button onClick={() => setIsOpen(false)} className="text-neutral-400 hover:text-neutral-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3 mb-6">
            {DEFAULT_MODELS.map((m) => (
              <div key={m.id} className="flex justify-between items-center p-3 bg-neutral-50 rounded-xl border border-neutral-100">
                <div>
                  <div className="font-medium text-neutral-900">{m.name}</div>
                  <div className="text-xs text-neutral-500">{m.id} &middot; {m.provider}</div>
                </div>
                <span className="text-xs bg-neutral-200 text-neutral-600 px-2 py-1 rounded-md">Default</span>
              </div>
            ))}
            {customModels.map((m, i) => (
              <div key={i} className="flex justify-between items-center p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                <div>
                  <div className="font-medium text-indigo-900">{m.name}</div>
                  <div className="text-xs text-indigo-500">{m.id} &middot; {m.provider}</div>
                </div>
                <button
                  onClick={() => handleRemove(i)}
                  className="text-indigo-400 hover:text-red-500 transition-colors p-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="border-t border-neutral-100 pt-6">
            <h4 className="text-sm font-medium text-neutral-900 mb-4">Add Custom Model</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. GPT-4o"
                  className="w-full text-sm rounded-lg border-neutral-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border outline-none"
                  value={newModel.name || ''}
                  onChange={(e) => setNewModel({ ...newModel, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Model ID</label>
                <input
                  type="text"
                  placeholder="e.g. gpt-4o"
                  className="w-full text-sm rounded-lg border-neutral-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border outline-none"
                  value={newModel.id || ''}
                  onChange={(e) => setNewModel({ ...newModel, id: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Provider</label>
                <select
                  className="w-full text-sm rounded-lg border-neutral-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border outline-none bg-white"
                  value={newModel.provider}
                  onChange={(e) => setNewModel({ ...newModel, provider: e.target.value as any })}
                >
                  <option value="openai-compatible">OpenAI Compatible</option>
                  <option value="gemini">Gemini</option>
                </select>
              </div>
              {newModel.provider === 'openai-compatible' && (
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Base URL</label>
                  <input
                    type="text"
                    placeholder="https://api.openai.com/v1"
                    className="w-full text-sm rounded-lg border-neutral-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border outline-none"
                    value={newModel.baseUrl || ''}
                    onChange={(e) => setNewModel({ ...newModel, baseUrl: e.target.value })}
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1">API Key</label>
                <input
                  type="password"
                  placeholder="sk-..."
                  className="w-full text-sm rounded-lg border-neutral-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border outline-none"
                  value={newModel.apiKey || ''}
                  onChange={(e) => setNewModel({ ...newModel, apiKey: e.target.value })}
                />
              </div>
            </div>
            <button
              onClick={handleAdd}
              disabled={!newModel.name || !newModel.id || !newModel.apiKey || (newModel.provider === 'openai-compatible' && !newModel.baseUrl)}
              className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Model
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
