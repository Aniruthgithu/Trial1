import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';
import Navbar from '../components/Navbar';
import { Loader2, Star, ArrowLeft, MessageCircle } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  category: string;
  image_url: string;
  seller_id: string;
}

export default function ProductDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [sellerPhone, setSellerPhone] = useState<string>('');

  useEffect(() => {
    if (id) {
      fetchProductDetails(id);
    }
  }, [id]);

  const fetchProductDetails = async (productId: string) => {
    setLoading(true);
    try {
      // Fetch product
      const { data: productData, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single();
      
      if (productError) throw productError;
      setProduct(productData);

      // Fetch seller phone from users table
      if (productData?.seller_id) {
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('phone')
          .eq('id', productData.seller_id)
          .single();
          
        if (!userError && userData) {
          setSellerPhone(userData.phone || '');
        }
      }

      // Fetch similar products
      if (productData?.category) {
        const { data: similarData, error: similarError } = await supabase
          .from('products')
          .select('*')
          .eq('category', productData.category)
          .neq('id', productId)
          .limit(4);
          
        if (!similarError && similarData) {
          setSimilarProducts(similarData);
        }
      }
    } catch (error) {
      console.error('Error fetching product details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBuyNow = () => {
    if (!product) return;
    
    // Default fallback number if seller phone is not configured
    const defaultNumber = "1234567890"; 
    const numberToUse = sellerPhone ? sellerPhone.replace(/\D/g,'') : defaultNumber;
    
    const message = `Hi! I'm interested in buying "${product.name}" priced at $${product.price.toFixed(2)}. Is it still available?`;
    const whatsappUrl = `https://wa.me/${numberToUse}?text=${encodeURIComponent(message)}`;
    
    window.open(whatsappUrl, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Product Not Found</h2>
        <button onClick={() => navigate('/home')} className="text-indigo-600 hover:underline">
          Go back home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button 
          onClick={() => navigate(-1)} 
          className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back</span>
        </button>

        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Product Image */}
            <div className="bg-gray-100 aspect-square md:aspect-auto flex items-center justify-center relative">
              {product.image_url ? (
                <img 
                  src={product.image_url} 
                  alt={product.name} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-gray-400 font-medium">No Image Available</div>
              )}
            </div>

            {/* Product Info */}
            <div className="p-8 md:p-12 flex flex-col">
              <div className="uppercase tracking-widest text-sm font-semibold text-indigo-600 mb-2">
                {product.category}
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight mb-4">
                {product.name}
              </h1>
              
              <div className="flex items-center gap-4 mb-6">
                 <div className="text-3xl font-extrabold text-gray-900">
                    ${product.price.toFixed(2)}
                 </div>
                 <div className="flex items-center gap-1 text-amber-400 bg-amber-50 px-3 py-1 rounded-full">
                    <Star className="w-5 h-5 fill-current" />
                    <span className="text-amber-700 font-semibold text-sm">4.8 (124 reviews)</span>
                 </div>
              </div>

              <div className="prose prose-indigo text-gray-600 mb-8 flex-grow">
                <p>{product.description}</p>
                <ul className="mt-4 space-y-2">
                  <li className="flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-indigo-600"></span> 
                     Premium quality materials
                  </li>
                  <li className="flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-indigo-600"></span> 
                     Fast shipping & easy returns
                  </li>
                </ul>
              </div>

              <button
                onClick={handleBuyNow}
                className="w-full sm:w-auto flex items-center justify-center gap-3 bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-xl text-lg font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <MessageCircle className="w-6 h-6" />
                Buy Now via WhatsApp
              </button>
              {!sellerPhone && (
                <p className="text-xs text-gray-400 mt-3 text-center sm:text-left">
                  Demo mode: Seller phone number is not available, will use a placeholder.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Similar Products */}
        {similarProducts.length > 0 && (
          <div className="mt-20">
            <h2 className="text-2xl font-bold text-gray-900 mb-8">Similar Products</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {similarProducts.map(sim => (
                <div 
                  key={sim.id}
                  onClick={() => navigate(`/product/${sim.id}`)}
                  className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow cursor-pointer border border-gray-100 overflow-hidden"
                >
                  <div className="aspect-square bg-gray-100">
                     {sim.image_url ? (
                       <img src={sim.image_url} alt={sim.name} className="w-full h-full object-cover" />
                     ) : (
                       <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">No Image</div>
                     )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 line-clamp-1">{sim.name}</h3>
                    <div className="text-indigo-600 font-bold mt-1">${sim.price.toFixed(2)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
