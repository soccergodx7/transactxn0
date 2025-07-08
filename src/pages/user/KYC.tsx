import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  Clock, 
  XCircle, 
  AlertCircle,
  Download,
  Trash2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface KYCDocument {
  id: string;
  type: string;
  name: string;
  status: 'pending' | 'approved' | 'rejected';
  uploadDate: string;
  size: string;
}

export const KYC = () => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [documents, setDocuments] = useState<KYCDocument[]>([
    {
      id: "1",
      type: "passport",
      name: "passport_john_doe.pdf",
      status: "approved",
      uploadDate: "2024-01-15",
      size: "2.1 MB"
    },
    {
      id: "2",
      type: "utility_bill",
      name: "electric_bill_january.pdf",
      status: "pending",
      uploadDate: "2024-01-20",
      size: "1.5 MB"
    }
  ]);

  const documentTypes = [
    { value: "passport", label: "Passport", required: true },
    { value: "drivers_license", label: "Driver's License", required: false },
    { value: "national_id", label: "National ID", required: true },
    { value: "utility_bill", label: "Utility Bill", required: true }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'pending': return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-600" />;
      default: return <AlertCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    // Simulate file upload
    setTimeout(() => {
      const newDocument: KYCDocument = {
        id: Date.now().toString(),
        type: "new_document",
        name: file.name,
        status: "pending",
        uploadDate: new Date().toISOString().split('T')[0],
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`
      };

      setDocuments(prev => [...prev, newDocument]);
      setUploading(false);

      toast({
        title: "Document uploaded",
        description: "Your document has been uploaded and is pending review.",
      });
    }, 2000);
  };

  const handleDelete = (id: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id));
    toast({
      title: "Document deleted",
      description: "The document has been removed successfully.",
    });
  };

  const approvedDocs = documents.filter(doc => doc.status === 'approved').length;
  const totalRequired = documentTypes.filter(type => type.required).length;
  const verificationProgress = (approvedDocs / totalRequired) * 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary">KYC Verification</h1>
        <p className="text-muted-foreground">Complete your identity verification process</p>
      </div>

      {/* Verification Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Verification Status
          </CardTitle>
          <CardDescription>
            Your identity verification progress
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Progress</span>
              <span className="text-sm text-muted-foreground">
                {approvedDocs} of {totalRequired} required documents approved
              </span>
            </div>
            <Progress value={verificationProgress} className="h-2" />
            <div className="flex items-center gap-2">
              {verificationProgress === 100 ? (
                <>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-green-600 font-medium">
                    Verification Complete
                  </span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4 text-yellow-600" />
                  <span className="text-sm text-yellow-600 font-medium">
                    Verification in Progress
                  </span>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Upload Documents */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Documents
          </CardTitle>
          <CardDescription>
            Upload required documents for identity verification
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="space-y-2">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Click to upload documents</p>
                  <p className="text-xs text-muted-foreground">
                    PDF, JPG, JPEG or PNG. Max file size 5MB.
                  </p>
                </div>
              </div>
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="mt-4"
              >
                {uploading ? "Uploading..." : "Select Files"}
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {documentTypes.map((type) => (
                <div
                  key={type.value}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{type.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {type.required ? "Required" : "Optional"}
                      </p>
                    </div>
                  </div>
                  <Badge variant={type.required ? "default" : "secondary"}>
                    {type.required ? "Required" : "Optional"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Uploaded Documents */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Uploaded Documents
          </CardTitle>
          <CardDescription>
            View and manage your uploaded documents
          </CardDescription>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2" />
              <p>No documents uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {documents.map((document) => (
                <div
                  key={document.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-4">
                    <FileText className="h-8 w-8 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{document.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Uploaded: {new Date(document.uploadDate).toLocaleDateString()} • {document.size}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(document.status)}
                      <Badge className={getStatusColor(document.status)}>
                        {document.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="icon" className="h-8 w-8">
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-8 w-8"
                        onClick={() => handleDelete(document.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Help & Information */}
      <Card>
        <CardHeader>
          <CardTitle>Verification Requirements</CardTitle>
          <CardDescription>
            Important information about the verification process
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="font-medium">Acceptable Documents</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Government-issued photo ID</li>
                  <li>• Passport or driver's license</li>
                  <li>• Utility bills (recent)</li>
                  <li>• Bank statements</li>
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium">Document Requirements</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Clear, readable images</li>
                  <li>• All corners visible</li>
                  <li>• No glare or shadows</li>
                  <li>• File size under 5MB</li>
                </ul>
              </div>
            </div>
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> Verification typically takes 1-3 business days. 
                You'll receive an email notification once your documents are reviewed.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};