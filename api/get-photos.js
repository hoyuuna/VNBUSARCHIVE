import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler(req, res) {

    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );


    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }


    const { plate, sort, limit = 10, uploader } = req.query;

    try {

        let query = supabase
            .from('photos')
            .select(`
                id,
                license_plate,
                url,
                views,
                created_at,
                location,
                note,
                status,
                vehicles (
                    operator,
                    type,
                    route_no,
                    model
                ),
                profiles (
                    username
                ),
                likes:photo_likes(count)
            `)
            .eq('status', 'approved');


        if (plate) {

            query = query.ilike('license_plate', `%${plate}%`);
        }

        if (uploader) {
        }


        if (sort === 'likes') {
            query = query.order('photo_likes(count)', { ascending: false });
        } else if (sort === 'views') {
            query = query.order('views', { ascending: false });
        } else {

            query = query.order('created_at', { ascending: false });
        }


        const finalLimit = Math.min(parseInt(limit), 50);
        query = query.limit(finalLimit);


        const { data, error } = await query;

        if (error) throw error;


        const formattedData = data.map(item => ({
            photo_id: item.id,
            image_url: item.url,
            license_plate: item.license_plate,
            operator: item.vehicles?.operator || "Unknown",
            route: item.vehicles?.route_no || null,
            model: item.vehicles?.model || null,
            stats: {
                views: item.views || 0,
                likes: item.likes?.[0]?.count || 0
            },
            uploader: item.profiles?.username || "Anonymous",
            location: item.location,
            posted_at: item.created_at
        }));


        res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');


        res.status(200).json({
            success: true,
            count: formattedData.length,
            filter: { plate, sort, limit: finalLimit },
            data: formattedData
        });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
}
