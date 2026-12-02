import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Upload,
  BrainCircuit,
  Server,
  Sparkles,
  FileCode,
  CheckCircle2,
  HelpCircle,
  Code2,
} from "lucide-react";
import {
  getVowelModelConfig,
  saveVowelModelConfig,
  VowelModelConfig,
} from "@/lib/vowelPredictor";
import { useLanguage } from "@/contexts/LanguageContext";

interface VowelModelUploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VowelModelUploadModal({
  open,
  onOpenChange,
}: VowelModelUploadModalProps) {
  const { language } = useLanguage();
  const [config, setConfig] = useState<VowelModelConfig>(getVowelModelConfig());
  const [customUrl, setCustomUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      const current = getVowelModelConfig();
      setConfig(current);
      setCustomUrl(current.customApiUrl || "");
    }
  }, [open]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      toast.success(`Selected model file: ${file.name}`);
    }
  };

  const handleSave = () => {
    setIsSaving(true);
    try {
      const updatedConfig: VowelModelConfig = {
        ...config,
        updatedAt: new Date().toISOString(),
      };

      if (config.modelType === "custom_api") {
        if (!customUrl.trim()) {
          toast.error("Please enter a valid API URL endpoint.");
          setIsSaving(false);
          return;
        }
        updatedConfig.customApiUrl = customUrl.trim();
        updatedConfig.modelFileName = `API Endpoint (${new URL(customUrl.trim()).hostname})`;
      } else if (config.modelType === "onnx_browser" || config.modelType === "tfjs_browser") {
        if (selectedFile) {
          updatedConfig.modelFileName = selectedFile.name;
        } else if (!config.modelFileName) {
          updatedConfig.modelFileName = "Custom User Vowel Model";
        }
      } else {
        updatedConfig.modelFileName = "Built-in Acoustic Formant Classifier";
      }

      saveVowelModelConfig(updatedConfig);
      setConfig(updatedConfig);
      toast.success("Vowel Model Configuration updated successfully!");
      onOpenChange(false);
    } catch (err) {
      console.error("Save model error:", err);
      toast.error("Failed to save configuration.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold font-heading">
                {language === "kn" ? "ಸ್ವರ ಉಚ್ಚಾರಣೆ AI ಮಾದರಿ ಸಂರಚನೆ" : "Vowel Pronunciation Model Settings"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {language === "kn"
                  ? "ನಿಮ್ಮ ತರಬೇತಿ ಪಡೆದ ಮಾದರಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ API ಮೂಲಕ ಸಂಪರ್ಕಿಸಿ"
                  : "Upload your trained vowel prediction model or connect a custom API"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Current status pill */}
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-secondary/50 border border-border">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
            <div>
              <p className="text-xs font-semibold">
                Active Model: <span className="text-primary">{config.modelFileName || "Formant Analyzer"}</span>
              </p>
              <p className="text-[10px] text-muted-foreground">
                Mode: {config.modelType.replace("_", " ").toUpperCase()}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[10px] uppercase font-mono">
            Ready
          </Badge>
        </div>

        <Tabs
          defaultValue={config.modelType}
          onValueChange={(val) =>
            setConfig({ ...config, modelType: val as VowelModelConfig["modelType"] })
          }
          className="w-full space-y-4"
        >
          <TabsList className="grid grid-cols-3 w-full bg-secondary/80">
            <TabsTrigger value="acoustic_formant" className="text-xs gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Built-in Formant
            </TabsTrigger>
            <TabsTrigger value="onnx_browser" className="text-xs gap-1.5">
              <Upload className="h-3.5 w-3.5" />
              File Upload
            </TabsTrigger>
            <TabsTrigger value="custom_api" className="text-xs gap-1.5">
              <Server className="h-3.5 w-3.5" />
              Python API Server
            </TabsTrigger>
          </TabsList>

          {/* Option 1: Built-in Acoustic Engine */}
          <TabsContent value="acoustic_formant" className="space-y-3 pt-2">
            <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
              <h4 className="text-sm font-bold flex items-center gap-2 text-primary">
                <Sparkles className="h-4 w-4" />
                Real-Time Acoustic Formant Engine
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Uses browser Web Audio API to extract fundamental pitch ($F_0$) and formant resonance frequencies ($F_1, F_2$) for all 15 Kannada vowels (ಅ, ಆ, ಇ, ಈ, ಉ, ಊ, ಋ, ಎ, ಏ, ಐ, ಒ, ಓ, ಔ, ಅಂ, ಅಃ). No external upload required.
              </p>
            </div>
          </TabsContent>

          {/* Option 2: Upload Trained File */}
          <TabsContent value="onnx_browser" className="space-y-4 pt-2">
            <div className="p-4 rounded-xl border border-dashed border-primary/40 bg-secondary/30 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
                <Upload className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold">Upload Model File (.onnx, .json, .tflite, .pkl)</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Drag and drop your trained model file or select from your computer
                </p>
              </div>
              <Input
                type="file"
                accept=".onnx,.json,.tflite,.bin,.pkl,.pt"
                onChange={handleFileUpload}
                className="max-w-xs mx-auto text-xs cursor-pointer"
              />
              {selectedFile && (
                <p className="text-xs font-semibold text-success flex items-center justify-center gap-1">
                  <FileCode className="h-3.5 w-3.5" /> Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            {/* Folder placement instruction */}
            <div className="p-3.5 rounded-xl bg-background border border-border space-y-2">
              <h5 className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                <HelpCircle className="h-3.5 w-3.5 text-primary" />
                Alternative File Placement:
              </h5>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                You can also place your exported ONNX model directly inside your project folder at:
                <br />
                <code className="text-[11px] bg-secondary px-2 py-0.5 rounded font-mono text-primary">
                  public/models/vowel_classifier.onnx
                </code>
              </p>
            </div>
          </TabsContent>

          {/* Option 3: Python API Server */}
          <TabsContent value="custom_api" className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Custom API Endpoint URL</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. http://127.0.0.1:8000/predict-vowel or http://localhost:5000/predict"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Your backend receives a <code className="font-mono bg-secondary px-1">multipart/form-data</code> request containing <code className="font-mono bg-secondary px-1">file</code> (audio .wav) and <code className="font-mono bg-secondary px-1">target_vowel</code>.
              </p>
            </div>

            {/* Sample FastAPI code guide */}
            <div className="p-3.5 rounded-xl bg-slate-950 text-slate-200 font-mono text-[10px] space-y-1.5 overflow-x-auto border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-slate-800 font-sans text-xs">
                <span className="flex items-center gap-1 font-bold">
                  <Code2 className="h-3.5 w-3.5 text-primary" /> Sample Python FastAPI Backend
                </span>
                <span>app.py</span>
              </div>
              <pre>{`from fastapi import FastAPI, UploadFile, Form
import torch # or librosa / sklearn

app = FastAPI()

@app.post("/predict-vowel")
async def predict(file: UploadFile, target_vowel: str = Form(...)):
    # 1. Load audio file bytes
    audio_bytes = await file.read()
    # 2. Run your trained model prediction
    # ...
    return {
        "is_correct": True,
        "accuracy_score": 92,
        "predicted_vowel": "ಅ",
        "feedback_en": "Spot-on vowel resonance!",
        "feedback_kn": "ಅದ್ಭುತ ಉಚ್ಚಾರಣೆ!"
    }`}</pre>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving} className="gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Save & Activate Model
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
