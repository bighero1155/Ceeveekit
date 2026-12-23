import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export default function NotFound({ message = "This page doesn't exist." }: { message?: string }) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-12 text-center">
            <p className="text-lg font-medium">{message}</p>
            <Button asChild variant="outline">
                <Link to="/resumes">Back to my resumes</Link>
            </Button>
        </div>
    );
}
