import { Annoyed, Frown, Laugh, Meh, Smile } from 'lucide-react';

// reflection ratings, from 1 to 5 (reflections.rating)
export const RATINGS = [
    { value: 1, label: 'Não gostei',    icon: Frown   },
    { value: 2, label: 'Pouco',         icon: Annoyed },
    { value: 3, label: 'Mais ou menos', icon: Meh     },
    { value: 4, label: 'Gostei',        icon: Smile   },
    { value: 5, label: 'Amei',          icon: Laugh   },
];

// "4 de 5, Gostei"
export function ratingText(rating: number) {
    const label = RATINGS.find((item) => item.value === rating)?.label;
    return label ? `${rating} de 5, ${label}` : `${rating} de 5`;
}